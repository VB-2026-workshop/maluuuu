import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createBuilding } from '../Three.js 模型/src/model.mjs';
import { circleTouchesBox, playerRadius, staticCollision } from './world-collision.mjs';
import { door,entryStair,floors as walkingFloors,groundFloor,terraceDoor } from './world-layout.mjs';
import { box } from './world-coast.mjs';
import { buildGhost } from './world-ghosts.mjs';
import { buildTerraceStatue } from './world-statue.mjs';
import { hatch } from './world-basement.mjs';
import { buildVisitor } from './world-visitor.mjs';
import { glowMaterial, solid, textureMaterial } from './world-materials.mjs';

function materialForScene(object, concrete, tile, wood, windowGlass){
  const source=object.material;
  const name=source.name;
  if(object.name==='窗玻璃') return windowGlass;
  if(name==='glass') return solid(0x53675f,{name,transparent:true,opacity:.28,depthWrite:false,roughness:.3});
  if(['wall','partition','foundation','slab','roof','outdoor'].includes(name)){
    return solid({wall:0xa69e86,partition:0x9e957a,foundation:0x665e4e,slab:0x908874,roof:0x6e6b5a,outdoor:0x817961}[name],
      {name,map:concrete.map,bumpMap:concrete.map,bumpScale:.036});
  }
  if(name==='tile') return tile;
  if(['wood','joinery','furniture'].includes(name)) return wood;
  return solid(source.color.clone().multiplyScalar(.68),{name});
}

function glazedPane(){
  const canvas=document.createElement('canvas');
  canvas.width=96;
  canvas.height=128;
  const ink=canvas.getContext('2d');
  const reflection=ink.createLinearGradient(4,10,91,115);
  reflection.addColorStop(0,'#81989c');
  reflection.addColorStop(.25,'#bac7c1');
  reflection.addColorStop(.36,'#8aa3aa');
  reflection.addColorStop(.69,'#6b838b');
  reflection.addColorStop(.82,'#a7b6b1');
  reflection.addColorStop(1,'#798d92');
  ink.fillStyle=reflection;
  ink.fillRect(0,0,96,128);
  ink.strokeStyle='#c5d7d9';
  ink.lineWidth=2;
  ink.strokeRect(1,1,94,126);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return solid(0xb8cfd0,{name:'窗玻璃',map,transparent:true,opacity:.47,depthWrite:false,
    emissive:0x34484d,emissiveIntensity:.29,roughness:.19,metalness:.16});
}

function buildTerraceDoor(scene,glass){
  const {left,right,near,far}=terraceDoor;
  const z=(near+far)/2,mid=(left+right)/2;
  const width=(right-left)/2;
  const frame=solid(0x65706a,{metalness:.24});
  const sliding=new T.Group();
  scene.add(sliding);
  const fixedWidth=width-.044;
  function leaf(parent,x,depth,w){
    box(parent,glass,x,1.045,depth,w-.052,2.025,.023);
    for(const dx of [-1,1]) box(parent,frame,x+dx*(w-.034)/2,1.045,depth,.034,2.08,.055);
    for(const y of [.026,2.066]) box(parent,frame,x,y,depth,w,.043,.055);
  }
  leaf(scene,(mid+right)/2,z-.026,fixedWidth);
  leaf(sliding,(left+mid)/2,z+.027,fixedWidth);
  box(sliding,frame,mid-.094,1.025,z+.075,.024,.148,.056);
  for(const y of [.017,2.087]) box(scene,frame,mid,y,z,right-left,.034,.12);
  let open=false;
  return {
    isOpen:()=>open,
    toggle(){open=!open;return open;},
    blocks(x,zAt,height){
      if(height+.035>2.1 || height+1.59<.04 || Math.abs(zAt-z)>.24) return false;
      const shift=sliding.position.x;
      return circleTouchesBox(x,zAt,mid,right,z-.056,z+.012) ||
        circleTouchesBox(x,zAt,left+shift,mid+shift,z+.008,z+.065);
    },
    update(dt){sliding.position.x=T.MathUtils.damp(sliding.position.x,open?width-.045:0,9,dt);},
  };
}

function lantern(scene,x,y,z,strength,color=0xffad62){
  const light=new T.PointLight(color,strength,9,2);
  light.position.set(x,y,z);
  const glow=new T.Sprite(glowMaterial(color));
  glow.position.copy(light.position);
  glow.scale.set(.93,.93,1);
  scene.add(light,glow);
  return light;
}

function mountPlaque(scene,walls,label,origin,direction,backing){
  const ray=new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...direction),0,1.4);
  const wall=ray.intersectObjects(walls.children.filter(mesh=>mesh.name==='牆'))[0];
  if(!wall) return;
  const canvas=document.createElement('canvas');
  canvas.width=256;
  canvas.height=112;
  const ink=canvas.getContext('2d');
  ink.fillStyle='#4d5049';
  ink.fillRect(0,0,canvas.width,canvas.height);
  ink.fillStyle='#ddd3b7';
  ink.font='600 56px "Microsoft JhengHei", sans-serif';
  ink.textAlign='center';
  ink.textBaseline='middle';
  ink.fillText(label,128,57);
  ink.fillStyle='#30322d';
  for(const x of [13,243]){
    ink.beginPath();
    ink.arc(x,56,3.6,0,Math.PI*2);
    ink.fill();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const front=solid(0xffffff,{map,roughness:.78});
  const plaque=new T.Mesh(new T.BoxGeometry(.24,.105,.010),[backing,backing,backing,backing,front,backing]);
  plaque.name=label;
  const normal=ray.ray.direction.clone().negate();
  plaque.position.copy(wall.point).addScaledVector(normal,.006);
  plaque.rotation.y=Math.atan2(normal.x,normal.z);
  scene.add(plaque);
}

function clearGamePassages(floors){
  for(const [level,{group}] of floors.entries()){
    group.traverse(piece=>{
      if(!piece.isGroup) return;
      const x=piece.position.x,z=-piece.position.z;
      if(level===0 && x>1.8){
        if(piece.name==='椅子'){
          piece.position.x=2.39;
          piece.scale.set(.74,1,.89);
        }
        if(piece.name==='檯面'){
          piece.position.x=2.61;
          piece.scale.x=.84;
        }
        if(piece.name==='廚房水槽' || piece.name==='爐台'){
          piece.position.x+=.075;
          piece.scale.x=.78;
        }
      }
      if(level===1 && x>1.4){
        if(piece.name==='桌面'){
          piece.position.x=2.65;
          piece.scale.x=.61;
        }
        if(piece.name==='椅子'){
          piece.position.x=2.56;
          piece.scale.set(.73,1,.81);
          if(z<0) piece.rotation.y=0;
        }
      }
      if(level===2){
        if(piece.name==='沙發' && x<-.4){
          piece.position.x=-.23;
          piece.scale.set(.75,1,.77);
        }
        if(piece.name==='茶几'){
          piece.position.x=-.24;
          piece.scale.set(.72,1,.70);
        }
        if(piece.name==='洗手台' && x>1.4){
          piece.position.x=2.55;
          piece.scale.x=.76;
        }
      }
    });
  }
}

function trimWallsBelowStairs(walls,stairs,storeyY){
  const treads=stairs.children.filter(mesh=>mesh.name==='踏階');
  const first=treads[0],last=treads.at(-1);
  const left=last.position.x-last.scale.x/2, right=first.position.x+first.scale.x/2;
  const near=first.position.z-first.scale.z/2, far=first.position.z+first.scale.z/2;
  const slope=Math.abs((last.position.y-first.position.y)/(last.position.x-first.position.x));
  const clearance=playerRadius*slope+.025;
  for(const wall of [...walls.children]){
    if(wall.name!=='牆') continue;
    const minX=wall.position.x-wall.scale.x/2, maxX=wall.position.x+wall.scale.x/2;
    const minZ=wall.position.z-wall.scale.z/2, maxZ=wall.position.z+wall.scale.z/2;
    if(minX<left-.001 || maxX>right+.001 || minZ<near-.024 || maxZ>far+.024) continue;
    const bottom=wall.position.y-wall.scale.y/2, top=wall.position.y+wall.scale.y/2;
    const sections=treads.map(tread=>({
      from:Math.max(minX,tread.position.x-tread.scale.x/2),
      to:Math.min(maxX,tread.position.x+tread.scale.x/2),
      top:Math.min(top,storeyY+tread.position.y-tread.scale.y/2),
    })).filter(section=>section.to-section.from>.001);
    if(!sections.some(section=>section.top<top)) continue;
    wall.removeFromParent();
    for(const section of sections){
      if(section.top<=bottom) continue;
      const support=wall.clone();
      support.position.x=(section.from+section.to)/2;
      support.position.y=(bottom+section.top)/2;
      support.scale.x=section.to-section.from;
      support.scale.y=section.top-bottom;
      support.userData.stairClearance=clearance;
      walls.add(support);
    }
  }
}

export function buildHouse(scene){
  const initialObjects=new Set(scene.children);
  const {root,floors}=createBuilding();
  root.rotation.y=Math.PI;
  clearGamePassages(floors);
  trimWallsBelowStairs(floors[0].walls[0],floors[1].stairs.children[0],floors[1].group.position.y);
  // Enclose the return flight so the one-storey hall cannot see through its treads.
  const returnFlight=floors[0].stairs.children[1];
  for(const step of [...returnFlight.children]){
    if(step.name==='踢面') returnFlight.remove(step);
    else if(step.name==='踏階'){
      const top=step.position.y+step.scale.y/2;
      step.position.y=top/2;
      step.scale.y=top;
    }
  }
  root.updateMatrixWorld(true);
  const loungeTable=floors[0].group.getObjectByName('櫃體');
  const tabletop=new T.Box3().setFromObject(loungeTable);
  const note=new T.Group();
  note.name='客廳茶几上的便條';
  note.position.set((tabletop.min.x+tabletop.max.x)/2-.12,tabletop.max.y+.011,
    (tabletop.min.z+tabletop.max.z)/2+.049);
  note.rotation.y=-.30;
  const sheet=solid(0xcbb88a),ink=solid(0x625a43);
  box(note,sheet,0,0,0,.205,.010,.139);
  box(note,solid(0x9d8b60),-.054,.014,0,.095,.012,.139).rotation.z=-.19;
  for(let i=0;i<3;i++) box(note,ink,.039,.008,-.036+.025*i,.069-i*.012,.0015,.003);
  scene.add(note);
  const loungeClue={x:note.position.x,z:note.position.z,clickBox:new T.Box3().setFromObject(note).expandByScalar(.082)};
  const colliders=[],mapWalls=[];
  const furniture=new Set(['檯面','櫃體','雙人床','沙發','浴缸','圓形浴池','吧台','椅子','桌面','茶几','洗手台','馬桶']);
  for(const level of floors){
    for(const wall of level.walls){
      for(const mesh of wall.children){
        if(!['牆','過梁','窗台牆','窗玻璃'].includes(mesh.name)) continue;
        const bounds=new T.Box3().setFromObject(mesh);
        bounds.max.y-=mesh.userData.stairClearance??0;
        colliders.push(bounds);
        mapWalls.push(bounds);
      }
    }
    level.group.traverse(object=>{
      if(object.isGroup && furniture.has(object.name)){
        colliders.push(new T.Box3().setFromObject(object));
      }
      if(object.isMesh && object.name==='玻璃欄杆') colliders.push(new T.Box3().setFromObject(object));
    });
  }
  const statue=buildTerraceStatue(scene,terraceDoor);
  colliders.push(statue.hitBox);
  const blocksStatic=staticCollision(colliders);

  const concrete=textureMaterial('concrete',0xa9a18d);
  const tile=textureMaterial('tile',0x9d987c);
  tile.bumpMap=tile.map;
  tile.bumpScale=.021;
  const wood=textureMaterial('wood',0x795c3f);
  const windowGlass=glazedPane();
  const rearDoor=buildTerraceDoor(scene,windowGlass);
  const materials=new Map(), bins=new Map();
  const scale=new T.Vector3();
  root.traverse(object=>{
    if(!object.isMesh) return;
    const key=object.name==='窗玻璃'?'窗玻璃':object.material;
    if(!materials.has(key)) materials.set(key,materialForScene(object,concrete,tile,wood,windowGlass));
    const material=materials.get(key);
    const part=object.geometry.index?object.geometry.toNonIndexed():object.geometry.clone();
    part.applyMatrix4(object.matrixWorld);
    object.matrixWorld.decompose(new T.Vector3(),new T.Quaternion(),scale);
    // Flip winding for the mirrored survey model before merging it under an identity transform.
    if(scale.x*scale.y*scale.z<0) {
      for(const attr of Object.values(part.attributes)){
        for(let i=0;i<attr.count;i+=3) for(let c=0;c<attr.itemSize;c++){
          const a=(i+1)*attr.itemSize+c,b=(i+2)*attr.itemSize+c;
          const value=attr.array[a];
          attr.array[a]=attr.array[b];
          attr.array[b]=value;
        }
      }
    }
    if(material.map && material!==wood && material!==windowGlass){
      const p=part.attributes.position,n=part.attributes.normal,u=part.attributes.uv;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        if(Math.abs(n.getY(i))>.55) u.setXY(i,x*.9,z*.9);
        else if(Math.abs(n.getX(i))>.55) u.setXY(i,z*.9,y*.9);
        else u.setXY(i,x*.9,y*.9);
      }
    }
    if(!bins.has(material)) bins.set(material,[]);
    bins.get(material).push(part);
  });
  for(const [material,parts] of bins){
    const mesh=new T.Mesh(mergeGeometries(parts),material);
    mesh.receiveShadow=true;
    mesh.castShadow=false;
    scene.add(mesh);
    parts.forEach(geometry=>geometry.dispose());
  }

  const hinge=new T.Group();
  hinge.position.set(door.x-.46,0,door.z);
  scene.add(hinge);
  box(hinge,wood,.46,1.04,0,.92,2.07,.087);
  box(hinge,solid(0x79715a),.76,.97,.083,.12,.047,.076);
  box(hinge,solid(0x5d675b,{roughness:.51}),.46,1.49,.048,.213,.48,.013);
  const fixture=solid(0xd6ab78,{emissive:0xd7792e,emissiveIntensity:1.9});
  box(scene,fixture,door.x,2.22,5.27,.26,.067,.14);
  const porch=lantern(scene,door.x,2.17,5.58,18);
  lantern(scene,-2.52,1.95,2.44,7,0xe9a96b);
  const bulb=box(scene,fixture,2.32,1.12,2.78,.65,.033,.12);
  const cellar=lantern(scene,2.06,.87,2.75,16,0xf9c77e);
  lantern(scene,1.0,-.20,.53,8,0xb8a875);
  for(const [x,y,z,power] of [[2.12,2.20,4.14,3.9],[-1.38,3.79,2.14,3.3],
    [2.12,5.2,3.93,3.8],[-1.90,9.83,1.0,3.1]]){
    lantern(scene,x,y,z,power,0xdeb080);
  }
  const hallLight=lantern(scene,-1.56,6.83,1.14,4.6,0xdeb080);
  lantern(scene,-.41,1.14,3.47,3.4,0xe7bd81);
  lantern(scene,statue.x-.36,2.10,statue.z+.38,.88,0xafb7ab);
  const plaqueEdge=solid(0x3d4038,{roughness:.74});
  mountPlaque(scene,floors[0].walls[0],'0.5F',[-.49,1.43,.56],[0,0,-1],plaqueEdge);
  for(const [level,label] of ['1.5F','2.5F','3.5F'].entries()){
    mountPlaque(scene,floors[level+1].walls[1],label,[2.15,2.91+level*3,3.84],[1,0,0],plaqueEdge);
  }

  const counter={x:2.50,y:-.57,z:2.60};
  const book=box(scene,solid(0x534537),counter.x,counter.y,counter.z,.28,.038,.35);
  book.rotation.y=.21;
  const leaf=box(scene,solid(0xb8a27a),counter.x,counter.y+.023,counter.z,.247,.009,.317);
  leaf.rotation.y=.21;
  const bookHitBox=new T.Box3().setFromObject(book).expandByScalar(.094);
  const handlamp=box(scene,fixture,2.60,-.41,3.1,.115,.25,.115);
  const hatchCover=box(scene,wood,hatch.x,hatch.y+.025,hatch.z,.78,.05,.68);
  box(scene,plaqueEdge,hatch.x,hatch.y+.067,hatch.z+.19,.19,.044,.033);
  const hatchHitBox=new T.Box3().setFromObject(hatchCover).expandByScalar(.12);

  const roomDoor={x:-1.93,y:6,z:1.34};
  const partition=solid(0x97917c,{map:concrete.map});
  const passage=[[-2.85,-2.48],[-1.38,.71]];
  for(const [a,b] of passage){
    const wall=box(scene,partition,(a+b)/2,7.50,roomDoor.z,b-a,3,.12);
    mapWalls.push(new T.Box3().setFromObject(wall));
  }
  box(scene,partition,roomDoor.x,8.61,roomDoor.z,1.10,.78,.12);
  const lock=box(scene,wood,roomDoor.x,7.05,roomDoor.z,1.09,2.10,.097);
  const handle=box(scene,plaqueEdge,roomDoor.x+.37,7.04,roomDoor.z+.065,.16,.055,.062);
  const roomHitBox=new T.Box3().setFromObject(lock).expandByScalar(.08);
  let roomUnlocked=false;
  const houseLights=scene.children.filter(object=>object.isLight&&!initialObjects.has(object));
  const lightHalos=scene.children.filter(object=>object.isSprite&&!initialObjects.has(object));
  let power=true;
  const cabinet=new T.Group();
  cabinet.position.set(2.354,-1.065,4.90);
  scene.add(cabinet);
  box(cabinet,wood,-.011,0,-.28,.045,.67,.54);
  box(cabinet,solid(0x6e6556),-.047,.147,-.488,.036,.036,.103);
  let cabinetAt=-Infinity;
  let hallAt=-Infinity;
  let open=false;
  let lampOn=true;
  let hingeSine=0,hingeCosine=1;
  return {
    rearDoor,statue,loungeClue,bookHitBox,hatchHitBox,mapWalls,roomDoor:{...roomDoor,clickBox:roomHitBox},
    unlockRoom(){roomUnlocked=true;lock.visible=handle.visible=false;},
    roomUnlocked:()=>roomUnlocked,
    powerIsOn:()=>power,
    cutPower(){
      power=false;
      for(const source of houseLights) source.intensity=0;
      for(const halo of lightHalos) halo.visible=false;
      fixture.emissiveIntensity=0;
      handlamp.visible=false;
    },
    isOpen:()=>open,
    toggleDoor(){ open=!open;return open; },
    toggleLight(){if(!power) return false;lampOn=!lampOn;return lampOn;},
    stirCabinet(time){cabinetAt=time;},
    flickerHall(time){hallAt=time;},
    blocks(x,z,height,surface){
      if(height>=5.72&&height<7.9&&Math.abs(z-roomDoor.z)<.21){
        if(passage.some(([a,b])=>x>a-.15&&x<b+.15)) return true;
        if(!roomUnlocked&&Math.abs(x-roomDoor.x)<.69) return true;
      }
      if(height<2.07 && height>-.5 && Math.abs(x-door.x)<1.0 && Math.abs(z-door.z)<1.1){
        const dx=x-hinge.position.x,dz=z-hinge.position.z;
        const localX=dx*hingeCosine-dz*hingeSine, localZ=dx*hingeSine+dz*hingeCosine;
        if(circleTouchesBox(localX,localZ,0,.92,-.047,.047)) return true;
      }
      if(surface===groundFloor){
        const {left,right,near,far}=entryStair.span;
        if(circleTouchesBox(x,z,left+.23,right,near,far) || walkingFloors[1][1].region(x,z)) return true;
      }
      return rearDoor.blocks(x,z,height) || blocksStatic(x,z,height);
    },
    update(time,dt){
      rearDoor.update(dt);
      hinge.rotation.y=T.MathUtils.damp(hinge.rotation.y,open?1.57:0,7,dt);
      hingeSine=Math.sin(hinge.rotation.y);
      hingeCosine=Math.cos(hinge.rotation.y);
      if(power){
        porch.intensity=16.5+Math.sin(time*14)*.59;
        cellar.intensity=lampOn?15.5+Math.sin(time*12)*1.5+Math.sin(time*31)*.9:2.8;
        handlamp.visible=lampOn;
        bulb.material.emissiveIntensity=lampOn?1.55:.12;
      }
      const age=time-cabinetAt;
      cabinet.rotation.y=.16*T.MathUtils.smoothstep(age,0,.42)*(1-T.MathUtils.smoothstep(age,4.3,6.0))
        +(age>2.75&&age<4.2?.038*Math.sin(age*31):0);
      const flicker=time-hallAt;
      const hallFlash=flicker<2.2&&Math.sin(flicker*18)<-.06;
      hallLight.intensity=power?(hallFlash?1.05:4.6):(hallFlash?2.4:0);
    },
  };
}

export function buildHaunting(scene,audio,onImpact,canAppear){
  const {figure,pose}=buildVisitor(scene);
  const rim=new T.PointLight(0xe1bb96,0,5.3,2);
  const foreground=new T.Scene();
  foreground.add(new T.HemisphereLight(0x939c9b,0x3f2922,.47));
  const anchor=new T.Vector3(), approach=new T.Vector3(), lateral=new T.Vector3(), modelOffset=new T.Vector3();
  scene.add(rim);
  figure.visible=false;
  let cue=null;
  const closeVisitors=new Map();

  return {
    get active(){return Boolean(cue?.started);},
    get overlay(){return cue?.turn&&cue.started?foreground:null;},
    queueTurn(when,side,model='stitched',aftermath='wet'){
      figure.visible=false;
      for(const visitor of closeVisitors.values()) visitor.figure.visible=false;
      cue={when,side,turn:true,model,aftermath,started:false,reacted:false};
    },
    queue(when,side,inside=false,aftermath='wet'){
      if(!cue) cue={when,side,inside,aftermath,started:false,reacted:false};
    },
    update(time,camera,player,forward){
      if(!cue || time<cue.when) return 0;
      const age=time-cue.when;
      if(age>.91){
        if(cue.turn){
          const visitor=closeVisitors.get(cue.model);
          if(visitor) visitor.figure.visible=false;
          scene.add(rim);
        }
        cue=null;
        rim.intensity=0;
        figure.visible=false;
        return 0;
      }
      if(cue.turn){
        if(!closeVisitors.has(cue.model)){
          const visitor=buildGhost(foreground,cue.model);
          closeVisitors.set(cue.model,{...visitor,modelScale:visitor.figure.scale.clone()});
        }
        const {figure:turnFigure,pose:turnPose,modelScale,encounterAnchor}=closeVisitors.get(cue.model);
        const lunge=T.MathUtils.smoothstep(age,.018,.20);
        const retreat=T.MathUtils.smoothstep(age,.61,.91);
        const dist=T.MathUtils.lerp(2.16,1.25,lunge)+retreat*.56;
        approach.set(forward.x,0,forward.z).normalize();
        const width=camera.getFilmWidth()/(camera.getFocalLength()*2);
        lateral.set(-approach.z,0,approach.x).multiplyScalar(cue.side*width*dist*(.76-.58*lunge));
        const scale=.97+lunge*.05;
        turnFigure.position.copy(camera.position).addScaledVector(forward,dist).add(lateral);
        turnFigure.rotation.set(-.11,Math.atan2(camera.position.x-turnFigure.position.x,camera.position.z-turnFigure.position.z),cue.side*(.30-.21*lunge));
        turnFigure.scale.copy(modelScale).multiplyScalar(scale);
        if(encounterAnchor){
          modelOffset.fromArray(encounterAnchor).multiply(turnFigure.scale).applyQuaternion(turnFigure.quaternion);
          turnFigure.position.sub(modelOffset);
        }else turnFigure.position.y-=1.67*scale;
        turnPose(time,.44+lunge*.56);
        rim.position.copy(camera.position).addScaledVector(lateral,.30);
        rim.intensity=(1-retreat)*(5.1+6.2*lunge);
        if(!cue.started){
          foreground.add(rim);
          turnFigure.visible=true;
          cue.started=true;
          audio.event(cue.model==='pane'?'glassApparition':'apparition',{
            x:turnFigure.position.x,y:camera.position.y,z:turnFigure.position.z,
          });
        }
        if(age>.62 && !cue.reacted && cue.aftermath){cue.reacted=true;onImpact(player,forward,cue.aftermath);}
        return Math.sin(age*32)*Math.max(0,1-age/.72)*1.2;
      }
      if(!cue.started){
        anchor.set(player.x,player.y,player.z);
        approach.set(forward.x,0,forward.z).normalize();
        const width=camera.getFilmWidth()/(camera.getFocalLength()*2);
        let clear=false;
        for(const [reach,side] of [[cue.inside?1.82:2.52,cue.side],[1.42,-cue.side],[1.07,0]]){
          lateral.set(-approach.z,0,approach.x).multiplyScalar(side*width*reach*.68);
          cue.reach=reach;
          const x=anchor.x+approach.x*reach+lateral.x,z=anchor.z+approach.z*reach+lateral.z;
          if(canAppear(x,z,anchor.y) && canAppear((anchor.x+x)*.5,(anchor.z+z)*.5,anchor.y)){
            clear=true;
            break;
          }
        }
        if(!clear && (cue.tries??0)<5){
          cue.tries=(cue.tries??0)+1;
          cue.when=time+.24;
          return 0;
        }
        cue.started=true;
        audio.event('apparition',{x:anchor.x+approach.x+lateral.x*.74,y:camera.position.y,z:anchor.z+approach.z+lateral.z*.74});
        figure.visible=true;
      }
      const lunge=T.MathUtils.smoothstep(age,.036,.24);
      const dist=cue.reach-lunge*(cue.reach-1.13);
      const retreat=T.MathUtils.smoothstep(age,.66,.91);
      figure.position.set(player.x,player.y,player.z).addScaledVector(approach,dist+retreat*.62)
        .addScaledVector(lateral,1-lunge*.76+retreat*.66);
      figure.position.y+=.09*Math.sin(age*12)-.06+T.MathUtils.clamp(forward.y,-.42,.42)*dist;
      figure.rotation.set(.06+lunge*.18,Math.atan2(camera.position.x-figure.position.x,camera.position.z-figure.position.z),cue.side*(.25-lunge*.31));
      figure.scale.set(.95,1.03+.13*lunge,.95);
      pose(time,.29+lunge*.71);
      rim.position.copy(camera.position).addScaledVector(lateral,.43);
      rim.intensity=(cue.inside?10:15)*(1-retreat)*(.87+.13*Math.sin(age*29));
      if(age>.69 && !cue.reacted){
        cue.reacted=true;
        onImpact(player,forward,cue.aftermath);
      }
      return Math.sin(age*26)*Math.max(0,1-age/.76);
    },
  };
}
