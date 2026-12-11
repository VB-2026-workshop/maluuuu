import * as T from 'three';
import { buildClassroom, classroomAt, classroomEnd } from './world-classroom.mjs';
import { box } from './world-coast.mjs';
import { groundHeight } from './world-layout.mjs';
import { solid } from './world-materials.mjs';

export const codaEnd=classroomEnd;
export const campPackedAt=19.32;
const smooth=T.MathUtils.smoothstep;
const driveAt=23.4;

function buildDrive(){
  const scene=new T.Scene();
  scene.background=new T.Color(0xb1aba0);
  scene.fog=new T.FogExp2(0xb1aba0,.037);
  const camera=new T.PerspectiveCamera(49,1,.045,78);
  const dash=solid(0x242a2c),trim=solid(0x454649), seats=solid(0x27292b);
  const sand=solid(0x848579),asphalt=solid(0x515657),stripe=solid(0xccc3a2);
  const sky=new T.HemisphereLight(0xdadddf,0x50433c,2.4);
  scene.add(sky);
  box(scene,sand,0,-.09,-26,83,.20,70);
  box(scene,asphalt,0,.025,-28,6.2,.07,64);
  box(scene,stripe,-2.85,.067,-28,.08,.014,64);
  box(scene,stripe,2.85,.067,-28,.08,.014,64);
  const roadMarks=Array.from({length:14},()=>box(scene,stripe,0,.068,0,.08,.013,1.55));
  const foliage=new T.IcosahedronGeometry(1,1);
  const shade=solid(0x3c4943,{flatShading:true});
  const trees=Array.from({length:27},(_,i)=>{
    const shrub=new T.Mesh(foliage,shade);
    const side=i%2===0?1:-1;
    shrub.position.set(side*(4.9+(i%7)*.64),.66+i%4*.19,0);
    shrub.scale.set(.66+i%4*.23,.8+i%5*.20,.66+i%3*.41);
    scene.add(shrub);
    return shrub;
  });

  box(scene,dash,0,.78,-1.21,3.06,.32,1.45).rotation.x=-.08;
  box(scene,trim,0,.93,-1.77,3.06,.10,.63);
  box(scene,dash,0,2.34,-1.24,3.36,.15,1.55);
  for(const side of [-1,1]){
    box(scene,trim,side*1.41,1.61,-1.69,.14,1.44,.17).rotation.z=side*.22;
    box(scene,seats,side*1.5,.64,-.18,.18,.63,1.84);
  }
  const steering=new T.Mesh(new T.TorusGeometry(.28,.035,7,32),seats);
  steering.position.set(-.64,1.01,-.95);
  steering.rotation.x=-.36;
  scene.add(steering);
  box(scene,trim,-.64,.98,-.95,.46,.06,.08);

  const mirror=new T.Group();
  mirror.position.set(.15,1.97,-2.01);
  mirror.rotation.y=-.025;
  box(mirror,seats,0,0,0,1.37,.49,.085);
  box(mirror,trim,0,.26,-.018,.08,.13,.07);
  scene.add(mirror);
  const glass=document.createElement('canvas');
  const {width,height}=Object.assign(glass,{width:420,height:144});
  const ctx=glass.getContext('2d');
  const map=new T.CanvasTexture(glass);
  map.colorSpace=T.SRGBColorSpace;
  const surface=new T.Mesh(new T.PlaneGeometry(1.31,.429),new T.MeshBasicMaterial({map,fog:false}));
  surface.position.z=.045;
  mirror.add(surface);

  function drawReflection(age){
    ctx.fillStyle='#333e3f';
    ctx.fillRect(0,0,width,height);
    const morning=ctx.createLinearGradient(0,9,0,113);
    morning.addColorStop(0,'#b6b5aa');
    morning.addColorStop(.52,'#777e76');
    morning.addColorStop(1,'#4b5554');
    ctx.fillStyle=morning;
    ctx.fillRect(18,13,width-36,109);
    ctx.fillStyle='#657065';
    for(let i=0;i<7;i++){
      const shift=(age*34+i*34)%252;
      const x=i%2===0?199-shift:224+shift;
      ctx.fillRect(x,54-i%3*9,18+i*2,47);
    }
    ctx.fillStyle='#454a49';
    ctx.beginPath();
    ctx.moveTo(195,61);ctx.lineTo(223,61);ctx.lineTo(301,144);ctx.lineTo(109,144);
    ctx.closePath();ctx.fill();
    ctx.fillStyle='#272d32';
    for(const x of [23,304]){
      ctx.beginPath();ctx.ellipse(x+47,121,50,49,0,0,Math.PI*2);ctx.fill();
    }
    ctx.fillRect(0,121,width,23);

    // The bag is still on the rear bench when the car leaves.
    ctx.fillStyle='#a37d52';
    ctx.fillRect(132,105,34,23);
    ctx.fillStyle='#d8b787';
    for(let i=0;i<4;i++) ctx.fillRect(135+i*7,108,4,17);
    ctx.fillStyle='#ddcfaa59';
    ctx.fillRect(129,102,40,28);
    ctx.fillStyle='#744a38';
    ctx.fillRect(169,112,7,8);

    const presence=smooth(age,27.15,27.60)*(1-smooth(age,29.62,30.17));
    if(presence>0){
      ctx.globalAlpha=presence;
      const x=230+Math.sin(age*4.1)*2.2;
      ctx.fillStyle='#171c1c';
      ctx.beginPath();ctx.ellipse(x,107,39,43,-.08,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.ellipse(x-5,60,22,30,-.15,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#b7b2a683';ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(x+1,38);ctx.lineTo(x-3,59);ctx.lineTo(x+1,69);ctx.lineTo(x-1,83);ctx.stroke();
      ctx.strokeStyle='#50605f';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(x-19,58);ctx.lineTo(x-12,59);ctx.moveTo(x+6,56);ctx.lineTo(x+12,55);ctx.stroke();
      ctx.globalAlpha=1;
    }
    const edge=ctx.createRadialGradient(210,78,49,210,78,224);
    edge.addColorStop(0,'#10181500');edge.addColorStop(1,'#141b1bd4');
    ctx.fillStyle=edge;ctx.fillRect(0,0,width,height);
    map.needsUpdate=true;
  }

  let drawn=-1;
  return {scene,camera,update(age,aspect,still){
    const shift=age-driveAt;
    const close=smooth(age,25.25,27.25);
    for(const [i,mark] of roadMarks.entries()) mark.position.z=((shift*13+i*4.25)%59.5)-59;
    for(const [i,tree] of trees.entries()) tree.position.z=((shift*10+i*2.62)%70.74)-70;
    const vibration=still?0:Math.sin(shift*11.6)*.009;
    camera.position.set(T.MathUtils.lerp(-.51,.10,close),1.43+close*.24+vibration,.16-close*.56);
    camera.lookAt(T.MathUtils.lerp(-.22,.15,close),T.MathUtils.lerp(1.13,1.965,close),-2.05);
    if(aspect!==camera.aspect){camera.aspect=aspect;camera.updateProjectionMatrix();}
    const sample=Math.floor(age*18);
    if(sample!==drawn){drawReflection(age);drawn=sample;}
  }};
}

export function buildCoda(packShelters){
  const eye=new T.Vector3(),look=new T.Vector3();
  const drive=buildDrive();
  let classroom,packed=false;

  return {update(age,camera,still){
    if(age>=campPackedAt && !packed){
      packShelters();
      packed=true;
    }
    if(age>=classroomAt){
      classroom??=buildClassroom();
      classroom.update(age,camera.aspect,still);
      return classroom;
    }
    if(age>=driveAt){
      drive.update(age,camera.aspect,still);
      return drive;
    }
    if(age>=14.2){
      const lookUp=smooth(age,14.2,20.4);
      eye.set(27.26,1.53,58.9+lookUp*.45);
      look.set(25.25,1.05,53.4);
    }else{
      const up=smooth(age,.18,2.28);
      eye.set(24.0,.65+up*.65,55.8);
      look.set(24.8,.40+up*.67,52.2);
    }
    camera.position.set(eye.x,groundHeight(eye.x,eye.z)+eye.y,eye.z);
    camera.lookAt(look.x,groundHeight(look.x,look.z)+look.y,look.z);
    if(!still) camera.rotateZ(Math.sin(age*8.4)*.12*(1-smooth(age,0,2.3)));
    return null;
  }};
}
