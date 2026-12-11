import * as T from 'three';
import { box } from './world-coast.mjs';
import { groundHeight } from './world-layout.mjs';
import { glowMaterial,solid } from './world-materials.mjs';

const smooth=T.MathUtils.smoothstep;
const clue={x:4.15,z:31.16};
const riseEnd=2.75;

export function buildForestOmen(scene,audio,notify,scare){
  const y=groundHeight(clue.x,clue.z);
  const prop=new T.Group();
  prop.position.set(clue.x,y,clue.z);
  prop.rotation.y=.32;
  const porcelain=solid(0xe0d3aa,{emissive:0x807657,emissiveIntensity:.3});
  const resin=solid(0x6c4843);
  const cord=solid(0x6d2b28);
  box(prop,resin,0,.045,0,.25,.07,.125).rotation.z=.11;
  for(let i=0;i<4;i++){
    const tooth=new T.Mesh(new T.CapsuleGeometry(.028,.043,2,7),porcelain);
    tooth.position.set((i-1.5)*.062,.089+Math.sin(i*.84)*.017,-.025+i*.009);
    tooth.rotation.z=(i-1.3)*.13;
    prop.add(tooth);
  }
  box(prop,cord,.108,.024,.085,.016,.014,.14).rotation.y=-.54;
  const glint=new T.Sprite(glowMaterial(0xb2a785));
  glint.position.set(0,.11,0);
  glint.scale.set(.25,.22,1);
  prop.add(glint);
  scene.add(prop);
  prop.visible=false;
  const hitBox=new T.Box3().setFromObject(prop,true).expandByScalar(.08);
  const sobPosition={x:clue.x-2.3,y:y+1.32,z:clue.z+1.75};
  let pickedAt=Infinity,nextSob=-Infinity,turnStart=0,turnSide=0,fadeSob,pocketed=false,sprung=false,now=0,breaths=0;

  function observeTurn(yaw){
    if(pickedAt===Infinity){turnStart=yaw;return;}
    if(!turnSide && Math.abs(yaw-turnStart)>=.90) turnSide=Math.sign(yaw-turnStart);
  }

  return {
    observeTurn,
    point:{...clue,reach:1.68,area:1,clickBox:hitBox,priority:()=>true,
      active:()=>prop.visible&&pickedAt===Infinity,label:()=>'撿起沾沙的假牙',
      use(){if(pickedAt===Infinity) pickedAt=now;}},
    busy:()=>now-pickedAt<riseEnd && Number.isFinite(pickedAt),
    dip(){
      const age=now-pickedAt;
      return .72*smooth(age,0,.63)*(1-smooth(age,.85,riseEnd));
    },
    update(time,player,area,yaw,searching){
      now=time;
      observeTurn(yaw);
      const distance=Math.hypot(player.x-clue.x,player.z-clue.z);
      const near=area===1&&searching&&distance<12;
      const age=time-pickedAt;
      prop.visible=near&&age<.67;
      glint.material.opacity=.48+.22*Math.sin(time*2.8);
      if(near&&age<.67){
        if(time>=nextSob){
          fadeSob=audio.event(breaths++%3===1?'forestBreath':'forestSobs',sobPosition);
          nextSob=time+5.0;
        }
      }else if(fadeSob){
        fadeSob();
        fadeSob=undefined;
        nextSob=-Infinity;
      }
      if(age>=.67&&!pocketed){
        pocketed=true;
        audio.event('shellPickup',{...clue,y:y+.1});
        notify('你撿起一截繫著紅線的假牙。女人的哭聲停了。',4.1);
      }
      if(!sprung && turnSide && age>=riseEnd+.18 && area===1){
        sprung=true;
        scare(turnSide);
      }
    },
  };
}
