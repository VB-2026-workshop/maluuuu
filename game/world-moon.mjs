import * as T from 'three';
import { box } from './world-coast.mjs';
import { glowMaterial,randomSeed,solid } from './world-materials.mjs';

export const moonLookAt=36.0;
export const moonSceneAt=38.0;
export const moonJumpAt=40.05;
export const moonHitAt=44.64;
export const moonEnd=45.64;
const smooth=T.MathUtils.smoothstep;
const round=new T.SphereGeometry(1,23,15);
const up=new T.Vector3(0,1,0);

function oval(parent,material,x,y,z,w,h,d){
  const mesh=new T.Mesh(round,material);
  mesh.position.set(x,y,z);
  mesh.scale.set(w,h,d);
  parent.add(mesh);
  return mesh;
}

function crescent(parent,material,x,y,z,size){
  const shape=new T.Shape();
  shape.moveTo(.25,.96);
  shape.bezierCurveTo(-.62,.97,-1.05,.30,-.93,-.27);
  shape.bezierCurveTo(-.77,-1.03,.24,-1.14,.78,-.51);
  shape.bezierCurveTo(.15,-.76,-.43,-.43,-.48,.08);
  shape.bezierCurveTo(-.50,.46,-.14,.81,.25,.96);
  const mesh=new T.Mesh(new T.ShapeGeometry(shape,24),material);
  mesh.position.set(x,y,z);
  mesh.scale.setScalar(size);
  parent.add(mesh);
  return mesh;
}

function strut(parent,material,top,bottom){
  const mesh=new T.Mesh(new T.CylinderGeometry(top,bottom,1,12),material);
  parent.add(mesh);
  return mesh;
}

function connect(mesh,a,b){
  const difference=b.clone().sub(a);
  mesh.position.copy(a).addScaledVector(difference,.5);
  mesh.scale.y=difference.length();
  mesh.quaternion.setFromUnitVectors(up,difference.normalize());
}

function moonTexture(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const paint=canvas.getContext('2d');
  const base=paint.createRadialGradient(211,186,22,263,258,326);
  base.addColorStop(0,'#f2ecd3');
  base.addColorStop(.62,'#c3c4b8');
  base.addColorStop(1,'#717987');
  paint.fillStyle=base;
  paint.fillRect(0,0,512,512);
  const rng=randomSeed(439);
  for(let i=0;i<172;i++){
    const x=rng()*512,y=rng()*512,r=8+rng()**1.8*43;
    const bowl=paint.createRadialGradient(x-r*.19,y+r*.13,1,x,y,r);
    bowl.addColorStop(0,'#5d687266');
    bowl.addColorStop(.49,'#7d827b50');
    bowl.addColorStop(.74,'#d2d0b46d');
    bowl.addColorStop(.89,'#f4eed31f');
    bowl.addColorStop(1,'#8f97a500');
    paint.fillStyle=bowl;
    paint.fillRect(x-r,y-r,r*2,r*2);
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

function buildMoonCourier(scene){
  const body=new T.Group(), head=new T.Group(), hammer=new T.Group();
  body.name='潮汐巡夜人';
  hammer.name='月紋槌';
  scene.add(body);
  body.add(head,hammer);
  const ink=solid(0x23213a), velour=solid(0x342d6d,{roughness:.48,metalness:.14});
  const purple=solid(0x71356f,{roughness:.65,side:T.DoubleSide});
  const pale=solid(0xc9d4dc), cream=solid(0xf2cbb0,{roughness:.66});
  const iris=solid(0x345d6b,{roughness:.22});
  const silver=solid(0xb2bcd4,{roughness:.33,metalness:.65});
  const gold=solid(0xffc387,{roughness:.38,metalness:.36});
  const moonGold=new T.MeshBasicMaterial({color:0xffc891,side:T.DoubleSide});
  const purpleGlow=solid(0x663a66,{emissive:0x6a2d57,emissiveIntensity:.7,roughness:.52});
  const eyeWhite=solid(0xf6e4e3);
  const nose=solid(0xd49e93);

  oval(body,velour,0,1.13,0,.235,.29,.139);
  oval(body,cream,0,1.425,0,.084,.101,.078);
  const skirt=new T.Mesh(new T.CylinderGeometry(.152,.36,.34,40,5,true),purple);
  const folds=skirt.geometry.attributes.position;
  for(let i=0;i<folds.count;i++){
    const x=folds.getX(i),z=folds.getZ(i),y=folds.getY(i);
    const angle=Math.atan2(x,z),fold=.020*Math.cos(angle*13);
    folds.setXYZ(i,x+fold*Math.sin(angle),y+.050*Math.sin(angle*4)*(y<0?1:0),z+fold*Math.cos(angle));
  }
  skirt.geometry.computeVertexNormals();
  skirt.position.y=.822;
  body.add(skirt);
  const belt=new T.Mesh(new T.CylinderGeometry(.16,.174,.064,30),silver);
  belt.position.y=.977;
  body.add(belt);
  crescent(body,moonGold,-.016,1.24,.133,.083);
  oval(body,pale,-.122,1.357,.082,.14,.021,.09).rotation.z=-.15;
  oval(body,pale,.112,1.365,.083,.14,.021,.09).rotation.z=.14;

  head.position.set(0,1.607,-.021);
  oval(head,cream,0,0,0,.169,.205,.146);
  oval(head,cream,0,-.071,.045,.128,.119,.108);
  oval(head,ink,0,.086,-.034,.181,.150,.131);
  for(const side of [-1,1]){
    oval(head,ink,side*.114,.070,.085,.067,.128,.057).rotation.z=-side*.40;
    oval(head,ink,side*.155,-.046,-.013,.080,.174,.084).rotation.z=-side*.30;
    oval(head,eyeWhite,side*.067,.006,.130,.050,.028,.026).rotation.z=side*.12;
    oval(head,iris,side*.066,.004,.153,.022,.028,.010);
    oval(head,ink,side*.067,.004,.160,.012,.021,.007);
    oval(head,eyeWhite,side*.067-.005,.019,.171,.007,.007,.005);
    oval(head,ink,side*.066,.035,.144,.049,.008,.010).rotation.z=side*.16;
    oval(head,cream,side*.164,-.030,-.002,.023,.053,.022);
    oval(head,gold,side*.168,-.073,.012,.012,.017,.010);
  }
  oval(head,nose,.006,-.046,.154,.028,.023,.018);
  oval(head,solid(0x885962),0,-.096,.133,.038,.008,.014).rotation.z=-.08;
  crescent(head,moonGold,.135,.106,.125,.047).rotation.z=-.41;

  const cape=new T.Group();
  for(const side of [-1,1]){
    const shape=new T.Shape();
    shape.moveTo(0,0);shape.lineTo(side*.26,.02);
    shape.quadraticCurveTo(side*.42,-.34,side*.53,-.83);
    shape.quadraticCurveTo(side*.39,-.75,side*.27,-.92);
    shape.quadraticCurveTo(side*.10,-.83,0,-.71);shape.closePath();
    const cloth=new T.Mesh(new T.ShapeGeometry(shape),side<0?purple:velour);
    cloth.rotation.y=side*.29;
    cape.add(cloth);
  }
  cape.position.set(0,1.32,-.11);
  body.add(cape);

  const arms=[-1,1].map(side=>({
    shoulder:new T.Vector3(side*.203,1.294,-.003),
    sleeve:strut(body,pale,.073,.046),
    bracer:strut(body,velour,.058,.043),
    glove:oval(body,cream,0,0,0,.062,.055,.069),
  }));
  const legs=[-1,1].map(side=>{
    const limb=new T.Group();
    limb.position.set(side*.112,.735,0);
    body.add(limb);
    oval(limb,cream,0,-.119,0,.081,.182,.083);
    oval(limb,velour,0,-.427,.016,.071,.194,.075);
    oval(limb,gold,0,-.251,.013,.078,.038,.081);
    oval(limb,silver,0,-.619,.059,.092,.081,.156);
    return limb;
  });

  const shaft=new T.Mesh(new T.CylinderGeometry(.035,.044,1.13,14),velour);
  shaft.position.y=.49;
  hammer.add(shaft);
  for(const y of [-.039,.14,.48,.91]){
    const grip=new T.Mesh(new T.CylinderGeometry(.050,.050,.051,14),gold);
    grip.position.y=y;hammer.add(grip);
  }
  const core=new T.Mesh(new T.CylinderGeometry(.203,.203,.69,32),purpleGlow);
  core.rotation.z=Math.PI/2;
  core.position.y=1.026;
  hammer.add(core);
  for(const side of [-1,1]){
    const cap=new T.Mesh(new T.CylinderGeometry(.205,.249,.119,32),silver);
    cap.rotation.z=side*Math.PI/2;
    cap.position.set(side*.34,1.026,0);
    hammer.add(cap);
    oval(hammer,pale,side*.418,1.026,0,.085,.210,.210);
  }
  crescent(hammer,moonGold,-.04,1.028,.204,.113);
  box(hammer,gold,0,1.026,-.206,.40,.026,.034);

  const leftClasp=new T.Vector3(0,.30,0),rightClasp=new T.Vector3(0,.59,0);
  const pos=new T.Vector3(), elbow=new T.Vector3();
  return {body,cape,hammer,pose(age,fly,stroke){
    head.rotation.set(.07+fly*.10,-.05+Math.sin(age*1.46)*.11,.06-fly*.16);
    cape.rotation.x=-.31+fly*.73+.15*Math.sin(age*6.2);
    for(const [i,leg] of legs.entries()){
      leg.rotation.set(-.16-fly*(i===0?.81:.47)+stroke*.31,i===0?-.06:.08,(i===0?-1:1)*(.09+fly*.19));
    }
    hammer.position.set(.29-stroke*.30,.82+fly*.38-stroke*.12,.154+fly*.11+stroke*.56);
    hammer.rotation.set(-.24+fly*.19+stroke*1.15,-.29+stroke*.29,-.42-fly*.43+stroke*.85);
    for(const [i,arm] of arms.entries()){
      pos.copy(i===0?leftClasp:rightClasp).applyEuler(hammer.rotation).add(hammer.position);
      elbow.copy(arm.shoulder).lerp(pos,.57);
      elbow.x+=(i===0?-1:1)*.115;
      elbow.y-=.087;
      connect(arm.sleeve,arm.shoulder,elbow);
      connect(arm.bracer,elbow,pos);
      arm.glove.position.copy(pos);
    }
  }};
}

export function buildMoonStrike(){
  const scene=new T.Scene();
  scene.background=new T.Color(0x090f27);
  const camera=new T.PerspectiveCamera(46,1,.04,90);
  camera.position.set(0,.82,8.8);
  const moon=new T.Mesh(new T.CircleGeometry(4.48,96),new T.MeshBasicMaterial({map:moonTexture(),color:0xffe8cb}));
  moon.name='月亮';
  moon.position.set(0,3.63,-16.9);
  scene.add(moon);
  const halo=new T.Sprite(glowMaterial(0x7387be));
  halo.position.set(0,3.64,-17.5);
  halo.scale.set(15.8,15.8,1);
  halo.material.opacity=.59;
  scene.add(halo);
  const positions=new Float32Array(128*3);
  const rng=randomSeed(8952);
  for(let i=0;i<positions.length;i+=3){
    positions[i]=(rng()-.5)*72;
    positions[i+1]=(rng()-.39)*50;
    positions[i+2]=-32-rng()*29;
  }
  const stars=new T.BufferGeometry();
  stars.setAttribute('position',new T.BufferAttribute(positions,3));
  scene.add(new T.Points(stars,new T.PointsMaterial({color:0xb3c3eb,size:.096,transparent:true,opacity:.83})));
  scene.add(new T.HemisphereLight(0xbbd9ff,0x803b69,1.88));
  const rim=new T.DirectionalLight(0xe7c9ff,3.05), front=new T.DirectionalLight(0xffd59d,2.65);
  rim.position.set(3.8,4,-5.8);front.position.set(-3.4,2.6,5.1);
  scene.add(rim,front);
  const courier=buildMoonCourier(scene);
  const skyAim=new T.Vector3(), subjectAim=new T.Vector3(), hammerAim=new T.Vector3();
  const motes=[];
  for(let i=0;i<28;i++){
    const vane=new T.Mesh(new T.OctahedronGeometry(.07+i%4*.018),new T.MeshBasicMaterial({
      color:i%3===0?0xf7ad7a:i%3===1?0xa6bcfd:0xd9b2e2,transparent:true,
    }));
    scene.add(vane);
    motes.push(vane);
  }
  return {scene,camera,moon:true,update(age,aspect,still){
    const jump=smooth(age,moonJumpAt,moonHitAt-.30);
    const lunge=smooth(age,moonHitAt-.60,moonHitAt+.06);
    const strike=smooth(age,moonHitAt-.32,moonHitAt+.04);
    const reveal=smooth(age,moonSceneAt+.35,moonJumpAt+.45);
    const retreat=smooth(age,moonHitAt,moonEnd)*.37;
    courier.body.visible=reveal>.03;
    courier.body.position.set(-.24+.83*Math.sin(jump*Math.PI)-.17*strike,
      3.02-2.37*jump+.72*Math.sin(jump*Math.PI)-.51*lunge,
      -14.9+20.4*jump+2.21*lunge-retreat);
    courier.body.scale.setScalar(.88+.12*reveal+.08*jump);
    courier.body.rotation.set(.11-jump*.07-lunge*.10,-.14+.30*jump,-.20+.31*jump-.12*strike);
    courier.pose(age,jump,strike);
    for(const [i,mote] of motes.entries()){
      const angle=i*2.4+age*.44, spread=.28+i%9*.141;
      mote.position.copy(courier.body.position);
      mote.position.x+=Math.cos(angle)*spread;
      mote.position.y+=.51+Math.sin(angle)*spread*.96;
      mote.position.z-=.30+i*.118;
      mote.rotation.set(i+age,angle,age*1.6);
      mote.visible=jump>.028 && jump<.998;
      mote.material.opacity=.76*Math.sin(jump*Math.PI);
    }
    camera.position.set(0,.82-(still?0:strike*.15),8.8);
    skyAim.set(0,2.92-1.76*jump,still?-11:-11+6*jump).sub(camera.position).normalize();
    if(courier.body.visible){
      courier.body.updateMatrixWorld(true);
      courier.body.localToWorld(subjectAim.set(.09,1.33,.08));
      courier.hammer.localToWorld(hammerAim.set(0,1.01,.03));
      subjectAim.lerp(hammerAim,strike*.76);
      subjectAim.z=Math.min(subjectAim.z,camera.position.z-.48);
      subjectAim.sub(camera.position).normalize();
      skyAim.lerp(subjectAim,smooth(age,moonJumpAt+.41,moonHitAt-1.45)*.94).normalize();
    }
    camera.lookAt(skyAim.add(camera.position));
    if(!still) camera.rotateZ((Math.sin(age*31)*.097)*(strike-retreat/.40)*smooth(age,moonHitAt-.21,moonHitAt+.16));
    if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix();}
  }};
}
