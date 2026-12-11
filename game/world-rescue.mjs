import * as T from 'three';
import { companions,createPerson } from './world-camp.mjs';
import { box } from './world-coast.mjs';
import { groundHeight,playerChair } from './world-layout.mjs';
import { solid } from './world-materials.mjs';
import { buildMoonStrike,moonEnd,moonLookAt,moonSceneAt } from './world-moon.mjs';

export const rescueEnd=moonEnd;
export const rescueCarryAt=21.35;

const wheelGeometry=new T.CylinderGeometry(.35,.35,.23,14);
const shapeGeometry=new T.IcosahedronGeometry(1,1);
const poleGeometry=new T.CylinderGeometry(1,1,1,8);
const up=new T.Vector3(0,1,0);
const smooth=T.MathUtils.smoothstep;

function ellipsoid(parent,material,x,y,z,w,h,d){
  const mesh=new T.Mesh(shapeGeometry,material);
  mesh.position.set(x,y,z);
  mesh.scale.set(w,h,d);
  parent.add(mesh);
  return mesh;
}

function limb(parent,material,from,to,radius){
  const start=new T.Vector3(...from),end=new T.Vector3(...to);
  const axis=end.clone().sub(start);
  const mesh=new T.Mesh(poleGeometry,material);
  mesh.position.copy(start).lerp(end,.5);
  mesh.scale.set(radius,axis.length(),radius);
  mesh.quaternion.setFromUnitVectors(up,axis.normalize());
  parent.add(mesh);
  return mesh;
}

function doorLabel(text,tint){
  const canvas=document.createElement('canvas');
  canvas.width=256;
  canvas.height=96;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=tint;
  ctx.font='bold 62px "Microsoft JhengHei", sans-serif';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillText(text,128,51);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
}

function vehicle(parent,label,ambulance=false){
  const body=new T.Group();
  body.scale.setScalar(.84);
  const paint=solid(0xe0e1d6,{roughness:.48,metalness:.13});
  const dark=solid(0x232b30),glass=solid(0x344750,{roughness:.25,metalness:.26});
  const accent=solid(ambulance?0x913a35:0x283b50);
  const metal=solid(0x707f86,{metalness:.54});
  const white=solid(0xfff0d2,{emissive:0xffdda0,emissiveIntensity:1.6});
  const tail=solid(0xa73522,{emissive:0xee4027,emissiveIntensity:.6});
  const red=solid(0xce4536,{emissive:0xff362b});
  const blue=ambulance?solid(0xcf5945,{emissive:0xff663d}):solid(0x325fcf,{emissive:0x467bff});
  const height=ambulance?2.16:1.66;

  box(body,paint,0,.63,0,1.76,.71,4.22);
  box(body,dark,0,.40,0,1.81,.18,4.28);
  box(body,glass,0,1.19,.39,1.61,.60,1.81);
  box(body,paint,0,1.50,.35,1.60,.12,1.94);
  box(body,glass,0,1.17,1.29,1.43,.43,.08).rotation.x=.36;
  if(ambulance){
    box(body,paint,0,1.58,-.73,1.75,1.03,2.53);
    box(body,glass,0,1.59,-2.008,1.10,.39,.046);
    box(body,accent,0,1.23,-2.015,1.74,.15,.035);
  }
  for(const sign of [-1,1]){
    box(body,accent,sign*.89,.79,0,.034,.20,4.06);
    const signMesh=new T.Mesh(new T.PlaneGeometry(.96,.36),label);
    signMesh.position.set(sign*.917,.82,.50);
    signMesh.rotation.y=sign*Math.PI*.5;
    body.add(signMesh);
    box(body,white,sign*.58,.72,2.12,.39,.16,.05);
    box(body,tail,sign*.68,.70,-2.13,.19,.19,.041);
    for(const axle of [-1.36,1.35]){
      const wheel=new T.Mesh(wheelGeometry,dark);
      wheel.position.set(sign*.89,.36,axle);
      wheel.rotation.z=Math.PI*.5;
      body.add(wheel);
      box(body,metal,sign*1.01,.36,axle,.035,.23,.23);
    }
  }
  box(body,dark,0,height-.055,.34,1.18,.12,.22);
  box(body,red,-.31,height+.03,.34,.52,.105,.21);
  box(body,blue,.31,height+.03,.34,.52,.105,.21);
  body.visible=false;
  parent.add(body);
  return {body,red,blue};
}

function carryTeam(parent){
  const group=new T.Group();
  group.name='救護員與山仔的擔架';
  const bed=new T.Group(), frame=solid(0x8d9696,{metalness:.46});
  const cloth=solid(0xb79259), blanket=solid(0x939d8a);
  box(bed,cloth,0,.78,0,.62,.080,1.91);
  for(const side of [-1,1]){
    box(bed,frame,side*.324,.77,0,.046,.046,2.34);
    for(const z of [-.68,.68]) box(bed,frame,side*.30,.57,z,.053,.40,.054).rotation.x=.16*Math.sign(z);
  }
  const patient=createPerson(bed,{x:0,z:0},companions[2],{x:0,z:1});
  patient.body.name='擔架上的山仔';
  patient.pose(1,0,0);
  patient.body.position.set(0,.93,.83);
  patient.body.rotation.x=-Math.PI/2;
  const cover=ellipsoid(bed,blanket,0,1.01,-.13,.294,.085,.64);
  group.add(bed);

  const jacket=solid(0x9c4235),reflector=solid(0xe1dbad),pants=solid(0x30383b);
  const skin=solid(0xaa846c),helmet=solid(0xc1cdc9),boot=solid(0x282829);
  const crewLegs=[];
  for(const sign of [-1,1]){
    const z=sign*1.36;
    box(group,jacket,0,1.14,z,.48,.52,.28);
    box(group,reflector,0,1.23,z,.482,.069,.284);
    ellipsoid(group,skin,0,1.55,z+.027,.109,.15,.105);
    ellipsoid(group,helmet,0,1.66,z,.121,.080,.125);
    box(group,solid(0xced2cb),0,1.52,z+.107,.14,.072,.017);
    for(const side of [-1,1]){
      const x=side*.321;
      limb(group,jacket,[side*.222,1.34,z],[x,.993,z-sign*.13],.071);
      limb(group,pants,[x,.993,z-sign*.13],[x,.82,sign*1.10],.055);
      ellipsoid(group,skin,x,.79,sign*1.10,.045,.044,.053);
      const leg=new T.Group();
      leg.position.set(side*.125,.875,z);
      box(leg,pants,0,-.413,0,.173,.82,.185);
      box(leg,boot,0,-.808,.05,.176,.115,.258);
      group.add(leg);
      crewLegs.push(leg);
    }
  }
  const light=new T.PointLight(0xe3dbbb,5.1,4.1,2);
  light.position.set(-.65,1.6,.35);
  group.add(light);
  group.visible=false;
  parent.add(group);
  return {group,pose(age,still){
    const gait=still?0:Math.sin(age*9.4);
    for(const [i,leg] of crewLegs.entries()) leg.rotation.x=gait*(i%2?-.30:.30);
    bed.position.y=gait*gait*.018;
    cover.scale.y=.085+(still?0:.005*Math.sin(age*3.5));
  }};
}

function kobeOfficer(parent){
  const body=new T.Group();
  body.scale.setScalar(1.13);
  const skin=solid(0x80533c),faceTone=solid(0x916047),hair=solid(0x282421);
  const ink=solid(0x302621),cloth=solid(0x332f44),trim=solid(0xb39453);
  const trousers=solid(0x252831),shoe=solid(0x1c1f21);
  ellipsoid(body,cloth,0,1.17,-.032,.282,.361,.169);
  box(body,cloth,0,1.08,.046,.48,.44,.267);
  box(body,trim,0,.956,.157,.474,.049,.047);
  for(const side of [-1,1]){
    box(body,trim,side*.183,1.355,.153,.054,.045,.057);
    limb(body,cloth,[side*.229,1.36,.019],[side*.322,1.08,.03],.082);
    limb(body,skin,[side*.323,1.08,.03],[side*.304,.864,.14],.063);
    ellipsoid(body,skin,side*.302,.852,.144,.043,.064,.039);
  }
  const number=new T.Mesh(new T.PlaneGeometry(.292,.116),doorLabel('24','#ebcb79'));
  number.position.set(.03,1.192,.188);
  body.add(number);
  box(body,trim,-.144,1.288,.187,.049,.056,.012);

  limb(body,skin,[0,1.35,.016],[0,1.55,.016],.076);
  ellipsoid(body,skin,0,1.635,.018,.126,.17,.117);
  ellipsoid(body,faceTone,0,1.589,.062,.112,.11,.079);
  ellipsoid(body,hair,0,1.756,-.012,.118,.053,.108);
  ellipsoid(body,skin,0,1.618,.134,.031,.041,.044);
  ellipsoid(body,ink,0,1.531,.120,.052,.028,.021);
  ellipsoid(body,solid(0x703f35),.003,1.566,.138,.041,.010,.016);
  for(const side of [-1,1]){
    ellipsoid(body,skin,side*.125,1.628,.023,.027,.044,.031);
    ellipsoid(body,solid(0xccc0ad),side*.052,1.660,.121,.029,.012,.016);
    ellipsoid(body,ink,side*.052,1.660,.136,.012,.010,.007);
    ellipsoid(body,ink,side*.051,1.680,.118,.035,.008,.016).rotation.z=side*.12;
  }

  const legs=[-.121,.121].map(x=>{
    const leg=new T.Group();
    leg.position.set(x,.884,0);
    box(leg,trousers,0,-.408,0,.172,.83,.179);
    box(leg,shoe,0,-.834,.046,.177,.102,.251);
    body.add(leg);
    return leg;
  });
  body.visible=false;
  parent.add(body);
  return {body,legs};
}

function rainbowCat(parent){
  const cat=new T.Group();
  cat.name='彩虹貓';
  cat.scale.setScalar(1.19);
  const fur=solid(0x7a8580),chin=solid(0xc5b697),nose=solid(0x282a25);
  ellipsoid(cat,fur,0,.28,-.12,.22,.20,.39);
  ellipsoid(cat,fur,0,.43,.16,.163,.152,.15);
  ellipsoid(cat,chin,0,.365,.279,.112,.072,.05);
  ellipsoid(cat,nose,0,.373,.321,.035,.022,.018);
  for(const sign of [-1,1]){
    const ear=new T.Mesh(new T.ConeGeometry(.075,.193,3),fur);
    ear.position.set(sign*.10,.58,.16);
    ear.rotation.z=sign*.13;
    cat.add(ear);
    ellipsoid(cat,solid(0xd7c27a,{emissive:0x917f38,emissiveIntensity:.65}),sign*.079,.457,.288,.029,.021,.012);
    for(const z of [-.31,.11]) limb(cat,fur,[sign*.117,.23,z],[sign*.128,.045,z+.025],.053);
  }
  const tail=limb(cat,fur,[0,.29,-.46],[.095,.66,-.64],.05);
  const arcs=new T.Group();
  arcs.name='貓咪的彩虹';
  arcs.position.set(0,.335,.32);
  [0xe7514c,0xef9236,0xf1cd4b,0x69b86f,0x54a8c8,0x6a71cc,0xa956bb].forEach((color,i)=>{
    const curve=new T.CatmullRomCurve3([
      new T.Vector3((i-3)*.023,0,0),new T.Vector3((i-3)*.04,.07,.31),
      new T.Vector3((i-3)*.057,.29,.62),new T.Vector3((i-3)*.074,.01,1.08),
    ]);
    arcs.add(new T.Mesh(new T.TubeGeometry(curve,16,.029,5,false),new T.MeshBasicMaterial({color})));
  });
  cat.add(arcs);
  const light=new T.PointLight(0xf9d8af,4.9,4,2);
  light.position.set(-.55,1.15,.27);
  cat.add(light);
  cat.visible=false;
  parent.add(cat);
  return age=>{
    cat.visible=age>=25.95;
    if(!cat.visible) return;
    const approach=smooth(age,25.95,28.17);
    const x=T.MathUtils.lerp(29.12,27.82,approach),z=T.MathUtils.lerp(54.74,54.14,approach);
    cat.position.set(x,groundHeight(x,z)+Math.abs(Math.sin(age*13))*.045*(1-approach),z);
    cat.rotation.y=-.27+.09*Math.sin(age*2.14);
    tail.rotation.x=Math.sin(age*3.18)*.28;
    arcs.visible=age>=28.35;
    arcs.scale.set(1,1+.08*Math.sin(age*4.7),Math.max(.01,smooth(age,28.35,29.45)));
  };
}

function route(points){
  return new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,groundHeight(x,z),z)));
}

function moveAlong(body,path,elapsed,from,to,face){
  const progress=smooth(elapsed,from,to);
  body.visible=elapsed>=from;
  if(!body.visible) return progress;
  path.getPointAt(progress,body.position);
  const direction=path.getTangentAt(progress);
  const heading=Math.atan2(direction.x,direction.z);
  if(face){
    const facing=Math.atan2(face[0]-body.position.x,face[1]-body.position.z);
    const turn=Math.atan2(Math.sin(facing-heading),Math.cos(facing-heading));
    body.rotation.y=heading+turn*smooth(progress,.76,1);
  }else body.rotation.y=heading;
  return progress;
}

const marks=[
  {from:[playerChair.x,1.11,playerChair.z],to:[24.8,.82,52.6],at:0,pass:1},
  {from:[24.8,1.63,55.3],to:[32.8,1.12,59.15],at:10.5,pass:2.15},
  {from:[24.43,1.52,55.02],to:[26.57,1.58,55.80],at:18.75,pass:1.20},
  {from:[26.10,1.04,54.83],to:[27.74,.53,54.37],at:26.30,pass:1.8},
];

export function buildRescue(scene){
  const setup=new T.Group();
  scene.add(setup);
  const updateCat=rainbowCat(setup);
  const patrol=vehicle(setup,doorLabel('警察','#eceadd'));
  const patrolRoute=route([[44,60.55],[37,60.17],[32.7,59.20],[29.65,57.65]]);
  const ambulance=vehicle(setup,doorLabel('救護','#f2dfd2'),true);
  const ambulanceRoute=route([[48,61.35],[42.1,61.43],[37,60.61],[33.45,59.48]]);
  const carriers=carryTeam(setup);
  const carryRoute=route([[25.87,50.94],[27.54,52.52],[28.59,53.82],[30.52,55.42],[32.13,57.55]]);
  const wash=new T.PointLight(0xe35039,0,10,2);
  setup.add(wash);
  const headlights=new T.SpotLight(0xffe2b9,34,20,.46,.66,1.55);
  headlights.position.set(0,.74,2.02);
  headlights.target.position.set(0,.12,9);
  patrol.body.add(headlights,headlights.target);
  const officer=kobeOfficer(setup);
  const officerRoute=route([[29.55,56.52],[28.30,55.95],[26.55,55.78]]);
  const eye=new T.Vector3(),look=new T.Vector3(),target=new T.Vector3();
  const initialRotation=new T.Quaternion();
  let moon;

  function cameraShot(age,camera,still){
    const next=marks.findIndex(shot=>age<shot.at);
    const index=next<0?marks.length-1:next-1;
    const shot=marks[index],previous=marks[Math.max(0,index-1)];
    const mix=still?1:smooth(age,shot.at,shot.at+shot.pass);
    eye.set(...previous.from).lerp(target.set(...shot.from),mix);
    eye.y+=groundHeight(eye.x,eye.z);
    look.set(...previous.to).lerp(target.set(...shot.to),mix);
    look.y+=groundHeight(look.x,look.z);
    if(carriers.group.visible){
      const watch=smooth(age,21.40,22.38)*(1-smooth(age,25.63,27.42));
      target.copy(carriers.group.position);
      target.y+=1.04;
      look.lerp(target,watch);
    }
    const upward=still?Number(age>=moonSceneAt-.15):smooth(age,moonLookAt,moonSceneAt);
    look.lerp(target.set(eye.x-4.8,eye.y+5.9,eye.z+7.3),upward);
    const entering=still?1:smooth(age,0,1.8);
    initialRotation.copy(camera.quaternion);
    camera.position.lerp(eye,entering);
    camera.lookAt(look);
    camera.quaternion.slerp(initialRotation,1-entering);
  }

  return {hide(){setup.visible=false;},update(age,camera,still){
    moveAlong(patrol.body,patrolRoute,age,12.25,17.05);
    moveAlong(ambulance.body,ambulanceRoute,age,14.90,19.42);
    const flip=Math.sin(age*8.5)>0;
    patrol.red.emissiveIntensity=still?1.45:flip?3.9:.55;
    patrol.blue.emissiveIntensity=still?1.45:flip?.55:3.9;
    ambulance.red.emissiveIntensity=still?1.3:flip?2.5:.6;
    ambulance.blue.emissiveIntensity=still?1.3:flip?.6:2.5;
    const lead=patrol.body;
    wash.position.set(lead.position.x,lead.position.y+1.68*lead.scale.y,lead.position.z);
    wash.color.setHex(still?0xa785b9:Math.sin(age*8.5)>0?0xed6247:0x5483e7);
    wash.intensity=lead.visible?(still?4:8):0;
    const progress=moveAlong(officer.body,officerRoute,age,17.38,20.15,[24.43,55.02]);
    const step=Math.sin(age*10)*.42*smooth(progress,0,.14)*(1-smooth(progress,.88,1));
    officer.legs[0].rotation.x=step;
    officer.legs[1].rotation.x=-step;
    moveAlong(carriers.group,carryRoute,age,rescueCarryAt,29.78);
    carriers.group.visible=age>=rescueCarryAt&&age<30.0;
    carriers.pose(age,still);
    updateCat(age);
    cameraShot(age,camera,still);
    if(age>=moonSceneAt){
      moon??=buildMoonStrike();
      moon.update(age,camera.aspect,still);
      return moon;
    }
    return null;
  }};
}
