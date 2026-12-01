import * as T from 'three';
import { addMesh, groundAt, standard } from './coast.mjs';
import { eelSize } from './survival.mjs';

const block=new T.BoxGeometry(1,1,1);
const rock=new T.IcosahedronGeometry(1,0);
const bead=new T.SphereGeometry(1,12,8);
const { sin,cos,PI }=Math;

function box(parent,material,x,y,z,w,h,d){
  const object=addMesh(parent,block,material,x,y,z);
  object.scale.set(w,h,d);
  return object;
}

export function addExplorer(scene) {
  const body=new T.Group();
  const coat=standard(0xbd553a);
  const trim=standard(0x894235);
  const boots=standard(0x363c34);
  const skin=standard(0xe6b48a);
  const bag=standard(0xc3975b);
  addMesh(body,new T.CapsuleGeometry(.245,.43,4,8),coat,0,1.04,0);
  addMesh(body,new T.SphereGeometry(.192,10,8),skin,0,1.59,.020);
  addMesh(body,new T.SphereGeometry(.213,12,8,0,PI*2,0,PI*.58),trim,0,1.64,.005);
  box(body,bag,0,1.08,-.249,.33,.395,.18);
  box(body,trim,0,1.11,-.35,.28,.087,.031);
  box(body,standard(0xd2ba7e),0,1.026,-.361,.057,.052,.02);
  const limb=(x,y,geometry,material)=>{
    const joint=new T.Group();
    joint.position.set(x,y,0);
    body.add(joint);
    addMesh(joint,geometry,material,0,-.20,0);
    return joint;
  };
  const arm=new T.CapsuleGeometry(.078,.27,4,7);
  const leg=new T.CapsuleGeometry(.086,.32,4,7);
  const arms=[limb(-.265,1.27,arm,trim),limb(.265,1.27,arm,trim)];
  box(body,boots,0,.54,0,.315,.145,.225);
  const legs=[limb(-.119,.46,leg,boots),limb(.119,.46,leg,boots)];
  arms.forEach(hand=>addMesh(hand,bead,skin,0,-.405,0).scale.setScalar(.085));
  scene.add(body);
  return { body, pose(time,speed,meal) {
    const swing=sin(time*10.2)*Math.min(1,speed/4)*.58;
    legs[0].rotation.x=swing;
    legs[1].rotation.x=-swing;
    arms[0].rotation.x=-swing;
    arms[1].rotation.x=swing;
    arms[1].rotation.z=0;
    if (meal!==null) {
      const reaching=Math.sin(Math.min(1,meal/.72)*PI*.5);
      arms[1].rotation.x=-.22-reaching*.95+(meal>2.12?-.32*Math.sin((meal-2.12)*3):0);
      arms[1].rotation.z=.10+sin(meal*1.8)*.12;
      arms[0].rotation.x=-.26*reaching;
      legs[0].rotation.x=-.27*reaching;
      legs[1].rotation.x=.13*reaching;
    }
  }};
}

export function addEel(scene) {
  const eel=new T.Group();
  const amber=[0xddb46e,0xc89354,0xd3a25c].map(color=>standard(color,{emissive:0x66330e,emissiveIntensity:.46}));
  const rings=Array.from({length:eelSize},(_,i)=> {
    const piece=addMesh(eel,bead,amber[i%3],0,0,0);
    const radius=i===0?.219:.183-i*.010;
    piece.scale.set(i===0?.245:.171-i*.005,radius,radius*.93);
    return piece;
  });
  const eye=standard(0x29251e,{roughness:.20});
  const shine=standard(0xffebc6,{emissive:0x7b5d34,emissiveIntensity:.45});
  for (const side of [-1,1]){
    addMesh(rings[0],bead,shine,-.42,.27,.86*side).scale.set(.32,.29,.19);
    addMesh(rings[0],bead,eye,-.55,.31,.975*side).scale.set(.145,.16,.085);
  }
  scene.add(eel);
  return { group:eel,
    snap(x,z) { eel.position.set(x,groundAt(x,z)+.44,z); },
    piece(index,target) { return rings[index].getWorldPosition(target); },
    update(time,dt,player,heading,amount) {
      const factor=1-Math.exp(-dt*6.7);
      const x=player.x+cos(heading)*1.13+sin(heading)*.30;
      const z=player.z-sin(heading)*1.13+cos(heading)*.30;
      eel.position.x+=(x-eel.position.x)*factor;
      eel.position.z+=(z-eel.position.z)*factor;
      eel.position.y=groundAt(eel.position.x,eel.position.z)+.48+.08*sin(time*3.5);
      eel.rotation.y=heading+PI/3+sin(time*1.2)*.32;
      rings.forEach((piece,i) => {
        piece.visible=i<amount;
        piece.position.set(i*.235-.42,.080*sin(time*6-i*.64),.176*cos(time*5.6-i*.78));
        piece.rotation.z=.20*sin(time*6-i*.56);
      });
    },
  };
}

const ash=standard(0x5a554a);
const timber=standard(0x795540);
const burn=standard(0x38322b);
const flameGeo=new T.ConeGeometry(.28,.93,5);
const sparkGeo=new T.OctahedronGeometry(.029);
const logGeo=new T.CylinderGeometry(.073,.098,.87,7);
const flameMaterials=[0xffaf59,0xff6739,0xffd580,0xffecb0].map(color=>new T.MeshBasicMaterial({color}));
const amberSpark=new T.MeshBasicMaterial({color:0xffbc71});

export function makeFire(scene,x,z){
  const group=new T.Group();
  group.position.set(x,groundAt(x,z),z);
  const bed=addMesh(group,new T.CircleGeometry(.68,11),burn,0,.024,0);
  bed.rotation.x=-PI/2;
  bed.castShadow=false;
  for (let i=0;i<10;i++){
    const angle=i*2*PI/10;
    const stone=addMesh(group,rock,ash,cos(angle)*.59,.095,sin(angle)*.59);
    stone.scale.set(.26,.17,.22);
    stone.rotation.y=angle+.2;
  }
  for (let i=0;i<4;i++) addMesh(group,logGeo,timber,0,.11+i%2*.07,0).rotation.set(PI/2,i*PI/4,0,'YXZ');
  const flames=flameMaterials.map((mat,i)=>{
    const flame=addMesh(group,flameGeo,mat,.12*i-.17,.47,.135*(i%2));
    flame.scale.setScalar(1-i*.13);
    flame.castShadow=false;
    return flame;
  });
  const sparks=Array.from({length:13},()=>{
    const spark=new T.Mesh(sparkGeo,amberSpark);
    group.add(spark);
    return spark;
  });
  scene.add(group);
  return { group, position:group.position,
    update(time){
      flames.forEach((flame,i)=>{
        flame.scale.y=(.74+sin(time*9.1+i*1.35)*.22)*(1-i*.09);
        flame.rotation.z=.13+sin(time*5.2+i*.9)*.21;
      });
      sparks.forEach((spark,i)=>{
        const p=(time*.65+i*.139)%1;
        spark.position.set(-p*.82+sin(i+time*2)*(.09+p*.11),.32+p*2.46,cos(i*.93+time)*(.06+p*.28));
        spark.scale.setScalar(1-p*.88);
      });
    },
    remove(){ scene.remove(group); bed.geometry.dispose(); },
  };
}

export function addMealProp(scene) {
  const group=new T.Group();
  const raw=new T.Color(0xe7a965);
  const roasted=new T.Color(0x8e4024);
  const fillet=addMesh(group,new T.IcosahedronGeometry(.20,1),standard(raw),0,.05,.15);
  fillet.scale.set(1.22,.68,.96);
  const stick=addMesh(group,new T.CylinderGeometry(.020,.025,.81,6),timber,0,0,-.04);
  stick.rotation.x=PI/2;
  const stripes=Array.from({length:3},(_,i)=>{
    const stripe=box(fillet,burn,-.085+i*.076,.139,0,.018,.021,.21);
    stripe.rotation.y=.18;
    return stripe;
  });
  group.visible=false;
  scene.add(group);
  return { group, update(position,yaw,progress,skewer,size) {
    group.visible=true;
    group.position.copy(position);
    group.rotation.y=yaw;
    stick.visible=skewer;
    fillet.material.color.copy(raw).lerp(roasted,progress);
    fillet.scale.set(1.22*size,.68*size,.96*size);
    stripes.forEach(stripe=>{ stripe.visible=progress>.48; });
  }};
}

export function makeSound() {
  let audio, master;
  let enabled=false;
  return {
    async toggle(){
      if (!audio) {
        audio=new AudioContext();
        master=audio.createGain();
        master.gain.value=0;
        master.connect(audio.destination);
        const sample=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate);
        const data=sample.getChannelData(0);
        let wind=0;
        for (let i=0;i<data.length;i++){
          wind=(wind+.026*(Math.random()*2-1))/1.026;
          data[i]=wind*2.9;
        }
        const filter=audio.createBiquadFilter();
        filter.frequency.value=410;
        const source=audio.createBufferSource();
        source.buffer=sample;
        source.loop=true;
        source.connect(filter).connect(master);
        source.start();
      }
      if (audio.state==='suspended') await audio.resume();
      enabled=!enabled;
      master.gain.setTargetAtTime(enabled?.28:0,audio.currentTime,.13);
      return enabled;
    },
    note(frequency,duration=.38){
      if (!enabled) return;
      const tone=audio.createOscillator();
      const gain=audio.createGain();
      const now=audio.currentTime;
      tone.frequency.value=frequency;
      gain.gain.setValueAtTime(.001,now);
      gain.gain.exponentialRampToValueAtTime(.16,now+.03);
      gain.gain.exponentialRampToValueAtTime(.001,now+duration);
      tone.connect(gain).connect(master);
      tone.start(now);
      tone.stop(now+duration+.02);
    },
  };
}
