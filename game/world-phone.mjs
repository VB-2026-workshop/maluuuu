import * as T from 'three';
import { createPerson } from './world-camp.mjs';
import { groundHeight } from './world-layout.mjs';
import { randomSeed, solid } from './world-materials.mjs';

function campPhoto(renderer,people,canvas){
  const {width,height}=canvas;
  const scene=new T.Scene();
  scene.background=new T.Color(0x61737b);
  scene.fog=new T.Fog(0x77807c,9,24);
  const camera=new T.PerspectiveCamera(43,width/height,.1,40);
  camera.position.set(.10,1.79,5.15);
  camera.lookAt(0,1.2,-.2);
  const sun=new T.DirectionalLight(0xffce9b,2.4);
  sun.position.set(-3,3,4);
  scene.add(new T.HemisphereLight(0xaac7cf,0x715442,1.7),sun);

  const sand=new T.Mesh(new T.PlaneGeometry(24,10),solid(0x88806a));
  sand.rotation.x=-Math.PI*.5;
  sand.position.z=-3.6;
  scene.add(sand);
  const water=new T.Mesh(new T.PlaneGeometry(45,12),new T.MeshBasicMaterial({color:0x53737f}));
  water.rotation.x=-Math.PI*.5;
  water.position.set(0,-.035,-11.6);
  scene.add(water);
  const tarp=new T.BufferGeometry();
  tarp.setAttribute('position',new T.Float32BufferAttribute([
    -2.35,0,-2, -.92,1.52,-2, .49,0,-2,
    -2.35,0,-2, -2.18,0,-4.2, -.81,1.47,-4.2,
    -2.35,0,-2, -.81,1.47,-4.2, -.92,1.52,-2,
    .49,0,-2, -.92,1.52,-2, -.81,1.47,-4.2,
    .49,0,-2, -.81,1.47,-4.2, .66,0,-4.2,
  ],3));
  tarp.computeVertexNormals();
  scene.add(new T.Mesh(tarp,solid(0x706747,{side:T.DoubleSide})));
  const eveningSun=new T.Mesh(new T.SphereGeometry(.31,18,12),new T.MeshBasicMaterial({color:0xffbb78,fog:false}));
  eveningSun.position.set(2.26,2.67,-6.8);
  scene.add(eveningSun);

  const cast=[people[1],people[0],people[2],{jacket:0x514e46,hat:0x362923,cap:false}];
  const portraits=cast.map((person,i)=>{
    const seat={x:(i-1.5)*.67,z:[.01,-.22,-.09,.15][i]};
    const portrait=createPerson(scene,seat,person,{x:.10,z:5.15});
    portrait.body.position.y=i===1?.045:0;
    portrait.pose(1,i*.9,0);
    portrait.head.rotation.set((i-1.5)*.025,(i-1.5)*.08,(i-1.5)*.043);
    return portrait;
  });

  const target=new T.WebGLRenderTarget(width,height);
  const formerTarget=renderer.getRenderTarget();
  const pixels=new Uint8Array(width*height*4);
  try{
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.readRenderTargetPixels(target,0,0,width,height,pixels);
  }finally{
    renderer.setRenderTarget(formerTarget);
    target.dispose();
    const resources=new Set();
    scene.traverse(node=>{
      if(node.isMesh){resources.add(node.geometry);resources.add(node.material);}
    });
    for(const resource of resources) resource.dispose();
  }
  if(!pixels.some((value,i)=>i%4!==3&&value>0)) return false;

  const ctx=canvas.getContext('2d');
  const image=ctx.createImageData(width,height);
  const rng=randomSeed(4173);
  const sRGB=Array.from({length:256},(_,i)=>255*(i<=.8?12.92*i/255:1.055*(i/255)**(1/2.4)-.055));
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    const source=((height-1-y)*width+x)*4;
    const output=(y*width+x)*4;
    const grain=(rng()-.5)*17;
    const shade=1-(Math.hypot(x/width-.5,(y/height-.5)*.85))**1.65*.40;
    for(let c=0;c<3;c++) image.data[output+c]=sRGB[pixels[source+c]]*shade+grain;
    image.data[output+3]=255;
  }
  ctx.putImageData(image,0,0);

  const head=portraits[2].head;
  const center=head.localToWorld(new T.Vector3(0,-.018,.111)).project(camera);
  const edge=head.localToWorld(new T.Vector3(.125,-.018,.111)).project(camera);
  const x=(center.x+1)*width*.5,y=(1-center.y)*height*.5;
  const size=Math.abs(edge.x-center.x)*width*.57;
  const ink=ctx.createRadialGradient(x,y,size*.43,x,y,size*1.45);
  ink.addColorStop(0,'#11171b');
  ink.addColorStop(.64,'#182128');
  ink.addColorStop(1,'#18212800');
  ctx.fillStyle=ink;
  ctx.beginPath();
  ctx.ellipse(x,y,size*1.14,size*1.46,-.08,0,Math.PI*2);
  ctx.fill();
  for(let i=0;i<18;i++){
    ctx.fillStyle=rng()>.21?'#1b212b9c':'#6e6f6d7a';
    ctx.fillRect(x+(rng()-.5)*size*1.6,y+(rng()-.5)*size*1.8,size*(.14+rng()*.67),rng()>.9?2:1);
  }
  return true;
}

export function createPhoneInspector(dialog,renderer,party,audio,onCall){
  const parts=Object.fromEntries(['phone-photo','phone-photo-toggle','phone-dial','phone-status','phone-status-line','phone-close'].map(id=>[id,document.getElementById(id)]));
  const photo=parts['phone-photo'];
  const toggle=parts['phone-photo-toggle'];
  const dial=parts['phone-dial'];
  const {x,z}=party.lostPhone;
  const position={x,y:groundHeight(x,z)+.46,z};
  const rings=[.62,2.05];
  let hasPhoto=false,missed=0,photoOpen=false,callAge=-1,ringIndex=0;
  let fade;

  function refresh(){
    const calling=callAge>=0;
    dialog.dataset.screen=calling?'ringing':photoOpen?'photo':'locked';
    toggle.textContent=photoOpen?'回鎖定畫面':'查看合照';
    toggle.disabled=calling||!hasPhoto;
    dial.disabled=calling;
    dial.textContent=calling?'正在撥號…':'請夏禾打給山仔';
    parts['phone-status'].textContent=missed?'未接來電':'露營群組';
    parts['phone-status-line'].textContent=missed?`夏禾 · ${missed} 通`:'夏禾　剛剛那張合照，傳我一下。';
  }

  function stopCall(){
    if(callAge<0) return;
    if(ringIndex) missed++;
    fade?.();
    fade=undefined;
    callAge=-1;
    party.setPhoneState(missed?'missed':'locked');
    refresh();
  }

  toggle.onclick=()=>{photoOpen=!photoOpen;refresh();};
  dial.onclick=()=>{
    if(!dialog.open || callAge>=0) return;
    onCall();
    photoOpen=false;
    callAge=0;
    ringIndex=0;
    party.setPhoneState('ringing');
    refresh();
  };
  parts['phone-close'].onclick=()=>dialog.close();
  dialog.addEventListener('close',stopCall);

  return {
    show(){
      if(dialog.open) return;
      if(!hasPhoto){
        try{
          hasPhoto=campPhoto(renderer,party.people,photo);
          if(hasPhoto) party.setPhoneWallpaper(photo);
        }catch(error){
          console.warn('Could not render the phone wallpaper.',error);
        }
      }
      photo.hidden=!hasPhoto;
      photoOpen=false;
      refresh();
      dialog.showModal();
    },
    update(dt){
      if(!dialog.open || callAge<0) return;
      callAge+=dt;
      if(ringIndex<rings.length && callAge>=rings[ringIndex]){
        ringIndex++;
        fade=audio.event('phone',position);
      }
      if(callAge>=3.42) stopCall();
    },
  };
}
