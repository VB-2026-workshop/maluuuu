import * as T from 'three';
import { box } from './world-coast.mjs';
import { groundHeight } from './world-layout.mjs';
import { glowMaterial, solid, textureMaterial } from './world-materials.mjs';

export function buildOutdoorClues(scene,landscape,audio,notify,cues){
  const drift={x:34.73,z:61.95};
  const wood=textureMaterial('wood',0x6c644d);
  const driftY=groundHeight(drift.x,drift.z);
  const branch=box(scene,wood,drift.x,driftY+.10,drift.z,.88,.18,.16);
  branch.rotation.y=.66;
  const container=new T.Group();
  container.position.set(drift.x+.11,driftY+.20,drift.z-.17);
  container.rotation.set(Math.PI/2,-.52,.47);
  const glass=solid(0x608269,{roughness:.36,metalness:.28});
  const bottle=new T.Mesh(new T.CylinderGeometry(.055,.072,.22,12),glass);
  const neck=new T.Mesh(new T.CylinderGeometry(.024,.042,.083,12),glass);
  neck.position.y=.146;
  box(container,solid(0xb39b6d),0,.20,0,.044,.032,.042);
  container.add(bottle,neck);
  scene.add(container);

  const trailLamp={x:-1.25,z:11.45};
  const lampY=groundHeight(trailLamp.x,trailLamp.z);
  box(scene,wood,trailLamp.x,lampY+.32,trailLamp.z,.14,.64,.15);
  const brass=solid(0x6a5c43), lens=solid(0x7c6a4e,{emissive:0xe29649,emissiveIntensity:.16});
  box(scene,brass,trailLamp.x,lampY+.64,trailLamp.z,.29,.08,.24);
  box(scene,lens,trailLamp.x,lampY+.76,trailLamp.z,.14,.17,.14);
  box(scene,brass,trailLamp.x,lampY+.87,trailLamp.z,.23,.04,.21);
  const light=new T.PointLight(0xe0ad72,0,8,1.9);
  const glow=new T.Sprite(glowMaterial(0xd09351));
  light.position.set(trailLamp.x,lampY+.84,trailLamp.z);
  glow.position.copy(light.position);
  glow.scale.set(.79,.79,1);
  glow.visible=false;
  scene.add(light,glow);
  let searched=false, lit=false;

  return [
    {...drift,promptY:driftY+.20,reach:1.48,area:0,focus:true,label:()=>'撿起漂流木旁的玻璃瓶',
      use(){
        audio.event('shoreGlass',{...drift,y:driftY+.20});
        container.rotation.x=1.11;
        if(!searched){
          box(scene,solid(0xc0a879),drift.x-.09,driftY+.22,drift.z+.13,.117,.011,.19).rotation.y=.42;
          searched=true;
        }
        notify('瓶裡有一張濕掉的便條。還讀得出的只有一句：「如果我今晚沒回來，就去找窗邊的燈。」',7.4);
      }},
    {x:14.2,z:45.89,promptY:groundHeight(14.2,45.89)+.65,reach:1.72,area:1,focus:true,label:()=>'撥開路邊的舊漁網',
      use(){
        if(cues.play([
          {at:0,text:'你拉起網角。網下卡著一根斷掉的手電筒掛繩。',hold:3.6},
          {at:2.78,sound:'branch',position:{x:13.9,y:groundHeight(13.9,46.3)+.72,z:46.3}},
          {at:3.88,text:'你放開漁網，它卻又往樹叢裡縮了一點。',hold:5.3,
            effect(){landscape.tugNet();}},
        ],{duration:4.3})) landscape.tugNet();
      }},
    {...trailLamp,promptY:lampY+.76,reach:1.74,area:1,label:()=>lit?'熄掉林口的提燈':'點亮林口的提燈',
      use(){
        lit=!lit;
        light.intensity=lit?12:0;
        glow.visible=lit;
        lens.emissiveIntensity=lit?2:.16;
        audio.event('tapeClick',{...trailLamp,y:lampY+.77});
        notify(lit?'提燈亮起來，舊屋的屋簷就在小徑盡頭。這裡也能當回程的記號。'
          :'火滅了，只剩屋簷下一點光。',5.8);
      }},
  ];
}
