import * as T from 'three';
import { companions,createPerson } from './world-camp.mjs';
import { box } from './world-coast.mjs';
import { buildGhost } from './world-ghosts.mjs';
import { solid, textureMaterial } from './world-materials.mjs';

export const classroomAt=30.9;
export const emptyDeskAt=classroomAt+10.2;
export const classroomTurnAt=classroomAt+18.6;
export const classroomScareAt=classroomTurnAt+.95;
export const classroomEnd=classroomScareAt+.46;
export const rearChair={x:.36,y:.47,z:3.65};

function makeBoard(scene,x,y,z,w,h,draw){
  const canvas=document.createElement('canvas');
  canvas.width=896;
  canvas.height=384;
  draw(canvas.getContext('2d'),canvas);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const board=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  board.position.set(x,y,z);
  scene.add(board);
}

export function buildClassroom(){
  const scene=new T.Scene();
  scene.background=new T.Color(0xc7cdcb);
  const camera=new T.PerspectiveCamera(52,1,.05,45);
  const wall=solid(0xbec2be),ceiling=textureMaterial('concrete',0x686966,3);
  const frame=solid(0x697377),metal=solid(0x46494b),pipe=solid(0x943b34,{metalness:.20});
  const floor=textureMaterial('sand',0xb3b5ad,8);
  const wood=textureMaterial('wood',0xbf9d75,1.5);
  const paper=solid(0xd6d5cf),dust=solid(0xa78c72);
  const roomLight=new T.HemisphereLight(0xe4ecee,0x968275,2.1);
  scene.add(roomLight);
  const windowLight=new T.DirectionalLight(0xf1e4ce,2.0);
  windowLight.position.set(-6,3.9,1.4);
  scene.add(windowLight);
  box(scene,floor,0,-.06,0,9.1,.12,11.4);
  box(scene,ceiling,0,3.16,0,9.1,.16,11.4);
  box(scene,wall,0,1.57,-5.55,9.1,3.14,.18);
  box(scene,wall,4.48,1.57,0,.18,3.14,11.4);
  box(scene,wall,0,1.57,5.6,9.1,3.14,.18);
  box(scene,wall,-4.48,.46,0,.18,.92,11.4);
  box(scene,wall,-4.48,2.84,0,.18,.59,11.4);
  for(const z of [-4.55,-2.62,-.68,1.26,3.2,5.2]) box(scene,frame,-4.475,1.70,z,.11,1.73,.095);
  box(scene,frame,-4.475,.926,0,.23,.061,11.4);
  box(scene,frame,-4.475,2.52,0,.13,.061,11.4);
  const distant=solid(0x9da8ae);
  for(let i=0;i<10;i++){
    const z=-14+i*3.15,h=1.6+i%4*.77;
    box(scene,distant,-12.9-i%3*.75,h/2-.29,z,4.6,h,2.35);
  }
  function rod(material,start,end,radius){
    const a=new T.Vector3(...start),delta=new T.Vector3(...end).sub(a);
    const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,delta.length(),12),material);
    mesh.position.copy(a).addScaledVector(delta,.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
    scene.add(mesh);
  }
  for(const z of [-3.45,.5,4.05]){
    box(scene,ceiling,0,2.98,z,9.1,.28,.54);
    rod(pipe,[-4.45,2.77,z+.42],[4.45,2.77,z+.42],.032);
  }
  for(const x of [-2.84,2.05]) rod(pipe,[x,2.78,-5.48],[x,2.78,5.53],.028);
  box(scene,solid(0x838887,{metalness:.34}),.43,2.89,-.33,.44,.23,9.6);
  const lamp=solid(0xf9f7f0,{emissive:0xf0f0e3,emissiveIntensity:1.09});
  for(const x of [-2.15,0,2.16]) for(const z of [-3.28,.03,3.28]){
    const fixture=new T.Mesh(new T.CylinderGeometry(.17,.195,.062,28),lamp);
    fixture.position.set(x,2.53,z);
    scene.add(fixture);
    rod(frame,[x,2.55,z],[x,3.035,z],.0055);
  }

  makeBoard(scene,-1.44,2.05,-5.443,4.08,1.34,(ink,{width,height})=>{
    ink.fillStyle='#c1c4be';ink.fillRect(0,0,width,height);
    ink.fillStyle='#47544b';ink.font='650 72px "Segoe UI",sans-serif';ink.fillText('VISION BASE',48,106);
    ink.font='34px "Microsoft JhengHei",sans-serif';ink.fillText('建築設計課',54,164);
    ink.font='26px "Microsoft JhengHei",sans-serif';ink.fillText('草模與基地討論',54,224);
    ink.strokeStyle='#768273';ink.lineWidth=3;
    ink.strokeRect(552,119,196,154);ink.strokeRect(572,138,156,116);
    for(let i=0;i<5;i++) ink.strokeRect(679,154+i*17,25,17);
    ink.strokeRect(593,166,69,64);
  });
  for(const [x,y] of [[1.20,2.23],[1.91,2.22],[1.20,1.66],[1.91,1.66]]){
    makeBoard(scene,x,y,-5.439,.62,.51,(ink,{width,height})=>{
      ink.fillStyle='#d5d6cf';ink.fillRect(0,0,width,height);
      ink.strokeStyle='#627978';ink.lineWidth=4;
      for(let i=0;i<5;i++) ink.strokeRect(99+i*58,59+i*17,550-i*59,230-i*25);
      ink.fillStyle='#566e6a';ink.fillRect(98,323,145,7);ink.fillRect(98,344,103,6);
    });
  }

  const shell=solid(0xd4d7d3,{roughness:.49});
  const smoothShell=new T.SphereGeometry(1,22,13);
  const pc=solid(0x252b2b),screen=solid(0x131819,{roughness:.42});
  const litScreen=solid(0x495756,{roughness:.43,emissive:0x47534d,emissiveIntensity:.52});
  function computer(x,z,awake){
    box(scene,pc,x,1.025,z-.22,.56,.345,.047);
    box(scene,awake?litScreen:screen,x,1.035,z-.194,.512,.282,.006);
    box(scene,frame,x,.812,z-.23,.057,.143,.049);
    box(scene,metal,x,.775,z-.17,.252,.018,.17);
    box(scene,pc,x+.383,.934,z-.24,.143,.337,.33);
    box(scene,frame,x+.447,1.038,z-.068,.013,.018,.009);
    box(scene,pc,x-.048,.776,z+.18,.306,.014,.105);
    box(scene,pc,x+.215,.777,z+.17,.057,.019,.092).rotation.y=.16;
  }
  function chair(x,z,occupied){
    const chairZ=z+(occupied?.49:.73);
    const seat=new T.Mesh(smoothShell,shell),back=new T.Mesh(smoothShell,shell);
    seat.position.set(x,.438,chairZ);
    seat.scale.set(.232,.027,.239);
    back.position.set(x,.667,chairZ+.176);
    back.scale.set(.225,.247,.039);
    back.rotation.x=.17;
    scene.add(seat,back);
    for(const side of [-1,1]){
      rod(metal,[x+side*.204,.021,chairZ+.218],[x+side*.15,.47,chairZ+.127],.013);
      rod(metal,[x+side*.207,.021,chairZ-.19],[x+side*.152,.44,chairZ-.11],.013);
    }
  }
  for(const z of [-2.44,.25]){
    box(scene,wood,-.33,.734,z,6.63,.068,1.03);
    for(const x of [-3.45,-.28,2.79]) for(const side of [-1,1]){
      box(scene,metal,x,.353,z+side*.40,.056,.706,.055);
    }
  }
  for(const [x,z,occupied] of [[-1.8,-2.44,true],[1.1,-2.44,true],[-2.67,.25,false],[-.46,.25,false],[1.78,.25,false]]){
    chair(x,z,occupied);
    computer(x,z,occupied);
    if(occupied) box(scene,paper,x-.42,.773,z+.19,.20,.006,.15).rotation.y=.19;
  }
  box(scene,frame,-1.45,.624,-4.94,4.78,1.246,.76);
  for(const x of [-3.02,-1.52,-.02]) computer(x,-4.78,false);

  // The adjacent equipment bay is visible under the same exposed ceiling.
  box(scene,frame,3.53,.54,-5.17,1.69,1.08,.62);
  box(scene,solid(0xb65b29),3.76,.37,-2.79,.48,.74,.43);
  box(scene,pc,3.76,.86,-2.82,.39,.196,.10);
  const robot=solid(0xd3d5cd,{roughness:.66});
  const robotDark=solid(0x313736,{roughness:.67});
  const base=new T.Mesh(new T.CylinderGeometry(.49,.52,.11,28),robotDark);
  base.position.set(3.24,.055,-4.12);
  base.name='機械手臂底座';
  scene.add(base);
  const pivots=[[3.24,.26,-4.12],[3.21,1.27,-4.38],[3.61,1.86,-4.61],[3.88,1.43,-3.99],[3.85,1.27,-3.79]];
  for(let i=0;i<pivots.length;i++){
    if(i>0) rod(robot,pivots[i-1],pivots[i],[.24,.153,.128,.102,.064][i-1]);
    const joint=new T.Mesh(smoothShell,i===pivots.length-1?robotDark:robot);
    joint.position.set(...pivots[i]);
    joint.scale.setScalar(.212-i*.035);
    scene.add(joint);
  }
  const harness=new T.CatmullRomCurve3([[3.04,.20,-4.14],[3.01,1.18,-4.21],[3.17,1.72,-4.45],
    [3.53,2.00,-4.53],[3.89,1.64,-4.07]].map(point=>new T.Vector3(...point)));
  scene.add(new T.Mesh(new T.TubeGeometry(harness,25,.026,9,false),robotDark));

  const emptyDesk=new T.Object3D();
  emptyDesk.name='柏川的空桌';
  emptyDesk.position.set(1.78,.65,.50);
  scene.add(emptyDesk);
  for(let i=0;i<7;i++) box(scene,dust,1.99+i*.029,.77,.27+Math.sin(i*2.1)*.041,.012,.006,.012).rotation.y=i*.67;

  function classmate(profile,x,z){
    const person=createPerson(scene,{x,z},profile,{x,z:z-2});
    person.body.name=profile.name;
    person.body.position.y=.004;
    return person;
  }
  const feather=classmate(companions[1],-1.80,-1.92);
  const kuei=classmate(companions[2],1.10,-1.92);

  const aim=new T.Vector3();
  const rear=new T.Vector3(), up=new T.Vector3(0,1,0);
  const front=new T.Vector3(.20,1.72,-5.35);
  const scareLight=new T.PointLight(0xafc5cd,0,3,2);
  scareLight.position.set(.82,1.83,2.04);
  scene.add(scareLight);
  let visitor;
  return {scene,camera,classroom:true,update(age,aspect,still){
    const glance=still?Number(age>=emptyDeskAt):T.MathUtils.smoothstep(age,emptyDeskAt,emptyDeskAt+1.90);
    const drift=still?0:T.MathUtils.smoothstep(age,emptyDeskAt+2,emptyDeskAt+6);
    camera.position.set(.17+glance*.24+drift*.11,1.40-glance*.10,2.67-glance*.64-drift*.12);
    aim.copy(front).lerp(emptyDesk.position,glance);
    if(age>=classroomTurnAt){
      const turn=still?Number(age>=classroomScareAt):T.MathUtils.smoothstep(age,classroomTurnAt+.33,classroomScareAt);
      const hit=age>=classroomScareAt && age<classroomEnd;
      const surge=still?0:T.MathUtils.smoothstep(age,classroomScareAt,classroomScareAt+.22);
      rear.copy(aim).sub(camera.position);
      rear.y=0;
      rear.normalize();
      aim.copy(camera.position).addScaledVector(rear.applyAxisAngle(up,-2.53*turn),1.8);
      aim.y=T.MathUtils.lerp(emptyDesk.position.y,1.70,turn);
      windowLight.intensity=2.0-1.55*turn;
      roomLight.intensity=2.1-1.52*turn;
      scareLight.intensity=hit?4.9:0;
      if(hit){
        visitor??=buildGhost(scene,'pane');
        const {figure,pose}=visitor;
        figure.position.copy(camera.position).addScaledVector(rear,1.47-surge*.54);
        figure.position.y=.02;
        figure.rotation.y=Math.atan2(-rear.x,-rear.z);
        pose(still?0:age,.72+surge*.28);
        figure.localToWorld(aim.copy(visitor.parts.face.position));
      }
      if(visitor) visitor.figure.visible=hit;
    }
    camera.lookAt(aim);
    if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix();}
    const code=age-classroomAt;
    feather.pose(0,code,0);
    kuei.pose(0,code+.86,0);
    feather.head.rotation.y=-.99*T.MathUtils.smoothstep(code,3.5,4.5)*(1-T.MathUtils.smoothstep(code,8.6,9.8));
    kuei.head.rotation.y=.95*T.MathUtils.smoothstep(code,6.65,7.48)*(1-T.MathUtils.smoothstep(code,9.8,11.3));
  }};
}
